import { FFmpeg, FFFSType } from "@ffmpeg/ffmpeg"
import { GetPyodide } from "src/downloader/helper/Pyodide"
import { General } from "src/Config"
import { GetAssets, GetDecompressedModule } from "src/downloader/utility/Assets"
import { NativeFS } from "src/downloader/utility/NativeFS"
import { Debugger } from "src/downloader/helper/Debug"

let loadPromise: Promise<FFmpeg> | null = null
export let ffmpeg: FFmpeg | undefined

export const Config = {
    DisableUnlink: false,
    Debug: new Debugger("FFMpeg"),
    UseNativeFS: false,
}

const DATA_URL_RE = /^data:_data\/([a-zA-Z]*)base64,([^"]*)/
const textEncoder = new TextEncoder()

const log = (...args: unknown[]) => {
    if (General.ShowLogs.FFMpeg) console.log("[FFMpeg]", ...args)
}

export const PatchWorker = () => {
    const NativeWorker = self.Worker

    function PatchedWorker(scriptURL: string, options?: WorkerOptions) {
        return new NativeWorker(scriptURL, { ...options, type: "classic" })
    }

    PatchedWorker.prototype = NativeWorker.prototype
    Object.setPrototypeOf(PatchedWorker, NativeWorker)
    self.Worker = PatchedWorker as unknown as typeof Worker
}

const fetchAsBlob = async (file: string | URL | File | Blob): Promise<Blob> => {
    if (file instanceof Blob) return file

    if (typeof file === "string" && DATA_URL_RE.test(file)) {
        const bin = atob(file.slice(file.indexOf(",") + 1))
        const bytes = new Uint8Array(bin.length)
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
        return new Blob([bytes])
    }

    const res = await fetch(file)
    return res.blob()
}

const LoadFFMpeg = (): Promise<FFmpeg> => {
    if (!loadPromise) {
        loadPromise = (async () => {
            log("loading")
            const instance = new FFmpeg()

            Config.Debug.Log("Decompressing and loading FFMpeg")
            const wasmURL = await GetDecompressedModule("/libs/ffmpeg/ffmpeg-core.wasm.br")

            await instance.load({
                coreURL: GetAssets("/libs/ffmpeg/ffmpeg-core.js"),
                wasmURL: wasmURL as string,
            })

            ffmpeg = instance
            log("loaded")
            Config.Debug.Log("Loaded FFMpeg")
            return instance
        })().catch((err) => {
            loadPromise = null
            throw err
        })
    }
    return loadPromise
}

const stripFileScheme = (p: string) => (p.startsWith("file:") ? p.slice(5) : p)

export async function Bridge(mode: "ffmpeg" | "ffprobe", rawArgs: unknown[], joint_out: boolean) {
    try {
        const [ff, pyodide] = await Promise.all([LoadFFMpeg(), GetPyodide()])
        if (!pyodide || !ff) return

        const args = rawArgs.map(String)
        const useNativeFS = Config.UseNativeFS
        const outPrefix = `${General.OutputFolder}/`

        // Unified mount table for /input (WORKERFS):
        // Both NativeFS files and Pyodide MEMFS files are mounted as Blobs/Files so FFmpeg
        // streams directly from them without copying into FFmpeg's Wasm heap.
        const mountTasks = new Map<string, Promise<{ name: string; data: Blob }>>()
        let tempCount = 0

        const mountRemoteInput = (url: string): string => {
            const mountName = `temp${tempCount++}`
            mountTasks.set(
                mountName,
                fetchAsBlob(url).then((blob) => ({ name: mountName, data: blob }))
            )
            return `/input/${mountName}`
        }

        const mountLocalInput = (cleanPath: string, unlinkFromPyodide: boolean): string => {
            const basename = cleanPath.slice(cleanPath.lastIndexOf("/") + 1)

            if (!mountTasks.has(basename)) {
                if (useNativeFS && cleanPath.startsWith(outPrefix)) {
                    // 1. NativeFS source -> fetch File handle snapshot from content script
                    mountTasks.set(
                        basename,
                        NativeFS<File>("getFile", { name: basename }).then((file) => ({
                            name: basename,
                            data: file,
                        }))
                    )
                } else {
                    // 2. Pyodide MEMFS source -> wrap in Blob and immediately unlink from Pyodide
                    // so only ONE copy exists in memory while FFmpeg reads it via WORKERFS.
                    log(`mounting ${cleanPath} from Pyodide into FFmpeg /input/${basename} (zero-copy)`)
                    const bytes = pyodide.FS.readFile(cleanPath)
                    const blob = new Blob([bytes as BlobPart])

                    const unlinkable = (
                        unlinkFromPyodide &&
                        !Config.DisableUnlink
                    )
                    &&
                    (
                        !cleanPath.endsWith(".m4a") &&
                        !cleanPath.endsWith(".webm")
                    )

                    if (unlinkable)
                        pyodide.FS.unlink(cleanPath)
                    
                    mountTasks.set(basename, Promise.resolve({ name: basename, data: blob }))
                }
            }

            return `/input/${basename}`
        }

        if (mode === "ffmpeg") {
            const cleanedArgs: string[] = []

            for (let i = 0; i < args.length; i++) {
                const arg = args[i]

                if (arg === "-headers") {
                    i++
                    continue
                }

                if (arg === "-i" && i + 1 < args.length) {
                    cleanedArgs.push("-i")
                    const clean = stripFileScheme(args[++i])

                    if (clean.includes("://"))
                        cleanedArgs.push(mountRemoteInput(clean))
                    else if (clean.startsWith("/"))
                        cleanedArgs.push(mountLocalInput(clean, true))
                    else
                        cleanedArgs.push(clean)
                    
                    continue
                }

                cleanedArgs.push(arg)
            }

            args.length = 0
            args.push(...cleanedArgs)

            // Map output path to FFmpeg root (/) so only the final muxed output touches FFmpeg MEMFS
            const lastIdx = args.length - 1
            if (lastIdx >= 0 && !args[lastIdx].startsWith("-")) {
                const outArg = stripFileScheme(args[lastIdx])
                if (outArg.startsWith(outPrefix))
                    args[lastIdx] = outArg.slice(outArg.lastIndexOf("/") + 1)
            }
        } else {
            for (let i = 0; i < args.length; i++) {
                const isFlaggedInput = args[i] === "-i" && i + 1 < args.length
                const targetIdx = isFlaggedInput ? i + 1 : i
                const candidate = args[targetIdx]

                if (!isFlaggedInput && !candidate.startsWith(outPrefix) && !candidate.startsWith("file:"))
                    continue
                
                const clean = stripFileScheme(candidate)
                if (clean.startsWith(outPrefix)) args[targetIdx] = mountLocalInput(clean, false)
                if (isFlaggedInput) i++
            }
        }

        // Mount all resolved Blobs and Files into /input in one WORKERFS call
        const mountedEntries = mountTasks.size > 0 ? await Promise.all(mountTasks.values()) : []
        if (mountedEntries.length > 0) {
            await ff.createDir("/input").catch(() => {})
            await ff.mount(FFFSType.WORKERFS, { blobs: mountedEntries }, "/input")
        }

        log(`running ${mode} command`, args)

        const stdoutChunks: string[] = []
        const stderrChunks: string[] = []

        const onLog = ({ type, message }: { type: string; message: string }) => {
            if (type === "stdout") {
                stdoutChunks.push(message)
                log(message)
            } else if (type === "stderr") {
                ;(joint_out ? stdoutChunks : stderrChunks).push(message)
                log(message)
            } else
                console.warn("unknown log type", type, message)
        }

        const onProgress = General.ShowLogs.FFMpeg
            ? ({ progress, time }: { progress: number; time: number }) => log(progress, time)
            : undefined

        ff.on("log", onLog)
        if (onProgress) ff.on("progress", onProgress)

        let code = 1
        try {
            code = mode === "ffmpeg" ? await ff.exec(args) : await ff.ffprobe(args)
        } finally {
            ff.off("log", onLog)
            if (onProgress) ff.off("progress", onProgress)

            if (mountedEntries.length > 0) {
                await ff.unmount("/input").catch(() => {})
                await ff.deleteDir("/input").catch(() => {})
            }
        }

        if (code !== 0) 
            log(`${mode} command failed with code ${code}`)
        else if (mode === "ffmpeg") {
            const lastArg = args.at(-1) ?? ""
            if (lastArg && !lastArg.startsWith("-") && !lastArg.includes(":")) {
                const outData = await ff.readFile(lastArg)
                if (useNativeFS) {
                    log(`writing file ${lastArg} from ffmpeg to NativeFS`)
                    const bytes = typeof outData === "string" ? textEncoder.encode(outData) : outData
                    const transferable =
                        bytes.byteOffset === 0 && bytes.byteLength === bytes.buffer.byteLength
                            ? bytes
                            : bytes.slice()
                    await NativeFS("writeFile", { name: lastArg, data: transferable }, [
                        transferable.buffer as ArrayBuffer,
                    ])
                } else {
                    const pyodideOut = `${outPrefix}${lastArg}`
                    log(`moving file ${lastArg} from ffmpeg to pyodide (${pyodideOut})`)
                    pyodide.FS.writeFile(pyodideOut, outData)
                }

                await ff.deleteFile(lastArg).catch(() => {})
            }
        }

        mountTasks.clear()
        mountedEntries.length = 0

        const dirEntries = await ff.listDir("/")
        await Promise.all(
            dirEntries
                .filter((entry) => !entry.isDir && entry.name !== "." && entry.name !== "..")
                .map((entry) => ff.deleteFile(`/${entry.name}`).catch(() => {}))
        )

        log("FFMpeg command finished")
        return [stdoutChunks.join(""), stderrChunks.join(""), code] as const
    } catch (err) {
        const e = err as Error
        console.warn("[FFMpeg]", e, e.toString())
        throw e
    }
}