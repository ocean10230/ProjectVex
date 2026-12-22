import { FFmpeg, FFFSType } from "@ffmpeg/ffmpeg"
import { GetPyodide } from "core/helper/Pyodide"
import { GetAssets, GetDecompressedModule } from "core/utility/Assets"
import { NativeFS } from "core/utility/NativeFS"
import { Debugger } from "core/helper/Debug"

import { General } from "src/Config"

let loadPromise: Promise<FFmpeg> | null = null
export let ffmpeg: FFmpeg | undefined

export const Config = {
    DisableUnlink: false,
    Debug: new Debugger("FFMpeg"),
    UseNativeFS: false,
}

const DATA_URL_HEADER_RE = /^data:_data\/[a-zA-Z]*base64$/
const B64_CHUNK_CHARS = 4 * 256 * 1024
const textEncoder = new TextEncoder()

const log = (...args: unknown[]) => {
    if (General.ShowLogs.FFMpeg) console.log("[FFmpeg]", ...args)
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

import { BridgeBase, MEMFS } from "core/utility/memfsBridge"
import { mimeOf } from "core/utility/Files"

export const FFmpegOutputs = {
    has: MEMFS.Has,
    url: MEMFS.URL,
    release: MEMFS.Release,
    rename: MEMFS.Rename,
    remove: MEMFS.Unlink,
}

const dataUrlPayloadStart = (s: string): number => {
    const comma = s.indexOf(",")
    if (comma < 0 || comma > 64) return -1
    return DATA_URL_HEADER_RE.test(s.slice(0, comma)) ? comma + 1 : -1
}

const decodeBase64Chunk = (chunk: string): Uint8Array => {
    const native = (Uint8Array as unknown as { fromBase64?: (s: string) => Uint8Array }).fromBase64
    if (native) return native.call(Uint8Array, chunk)

    const bin = atob(chunk)
    const bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
    return bytes
}

const base64ToBlob = (src: string, start: number): Blob => {
    const parts: BlobPart[] = []
    for (let i = start; i < src.length; i += B64_CHUNK_CHARS)
        parts.push(decodeBase64Chunk(src.slice(i, i + B64_CHUNK_CHARS)) as BlobPart)
    return new Blob(parts)
}

const fetchAsBlob = async (file: string | URL | File | Blob): Promise<Blob> => {
    if (file instanceof Blob) return file

    if (typeof file === "string") {
        const start = dataUrlPayloadStart(file)
        if (start >= 0) return base64ToBlob(file, start)
    }

    const res = await fetch(file)
    if (!res.ok) throw new Error(`Failed to fetch ${String(file)} (${res.status})`)
    return res.blob()
}

export const ToObjectURL = async (src: string | URL | File | Blob): Promise<string> =>
    URL.createObjectURL(await fetchAsBlob(src))

export const LoadFFMpeg = (): Promise<FFmpeg> => {
    if (!loadPromise) {
        loadPromise = (async () => {
            log("loading")
            const instance = new FFmpeg()

            Config.Debug.Log("Decompressing and loading FFMpeg")
            let wasmURL = (await GetDecompressedModule("/libs/ffmpeg/ffmpeg-core.wasm.br")) as string

            let tempObjectURL: string | null = null
            if (typeof wasmURL === "string" && wasmURL.startsWith("data:")) {
                tempObjectURL = await ToObjectURL(wasmURL)
                wasmURL = tempObjectURL
            }

            try {
                await instance.load({
                    coreURL: GetAssets("/libs/ffmpeg/ffmpeg-core.js"),
                    wasmURL,
                })
            } finally {
                if (tempObjectURL) URL.revokeObjectURL(tempObjectURL)
            }

            ffmpeg = instance
            log("loaded")
            Config.Debug.Log("Loaded FFMpeg")
            return instance
        })().catch((err) => {
            loadPromise = null
            Config.Debug.Error("Failed to initialize FFMpeg")
            throw err
        })
    }
    return loadPromise
}

const stripFileScheme = (p: string) => (p.startsWith("file:") ? p.slice(5) : p)

/* ------------------------------------------------------------------ */
/* Bridge                                                              */
/* ------------------------------------------------------------------ */

// ffmpeg.wasm is a single instance sharing one /input mount, so calls must not overlap
let queue: Promise<unknown> = Promise.resolve()
export function Bridge(mode: "ffmpeg" | "ffprobe", rawArgs: unknown[], joint_out: boolean) {
    const run = queue.then(() => BridgeImpl(mode, rawArgs, joint_out))
    queue = run.catch(() => {})
    return run
}

async function BridgeImpl(mode: "ffmpeg" | "ffprobe", rawArgs: unknown[], joint_out: boolean) {
    try {
        const [ff, pyodide] = await Promise.all([LoadFFMpeg(), GetPyodide()])
        if (!pyodide || !ff) return

        const args = rawArgs.map(String)
        const useNativeFS = Config.UseNativeFS
        const outPrefix = `${General.OutputFolder}/`

        const mountTasks = new Map<string, Promise<FFmpegMountTask>>()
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
                const stored = cleanPath.startsWith(outPrefix) ? BridgeBase.Files.Blobs.get(basename) : undefined

                if (stored) {
                    log(`mounting stored output ${basename} into FFmpeg /input/${basename}`)
                    mountTasks.set(basename, Promise.resolve({ name: basename, data: stored }))
                } else if (useNativeFS && cleanPath.startsWith(outPrefix)) {
                    mountTasks.set(
                        basename,
                        NativeFS<File>("getFile", { name: basename }).then((file) => ({
                            name: basename,
                            data: file,
                        }))
                    )
                } else {
                    log(`mounting ${cleanPath} from Pyodide into FFmpeg /input/${basename}`)
                    const node = pyodide.FS.lookupPath(cleanPath).node
                    const size: number = node.contents.length
                    const blob = new Blob([node.contents.subarray(0, size) as BlobPart])

                    if (unlinkFromPyodide && !Config.DisableUnlink) pyodide.FS.unlink(cleanPath)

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

                    if (clean.includes("://")) cleanedArgs.push(mountRemoteInput(clean))
                    else if (clean.startsWith("/")) cleanedArgs.push(mountLocalInput(clean, true))
                    else cleanedArgs.push(clean)

                    continue
                }

                cleanedArgs.push(arg)
            }

            args.length = 0
            args.push(...cleanedArgs)

            const lastIdx = args.length - 1
            if (lastIdx >= 0 && !args[lastIdx].startsWith("-")) {
                const outArg = stripFileScheme(args[lastIdx])
                if (outArg.startsWith(outPrefix)) args[lastIdx] = outArg.slice(outArg.lastIndexOf("/") + 1)
            }
        } else {
            for (let i = 0; i < args.length; i++) {
                const isFlaggedInput = args[i] === "-i" && i + 1 < args.length
                const targetIdx = isFlaggedInput ? i + 1 : i
                const candidate = args[targetIdx]

                if (!isFlaggedInput && !candidate.startsWith(outPrefix) && !candidate.startsWith("file:")) continue

                const clean = stripFileScheme(candidate)
                if (clean.startsWith(outPrefix)) args[targetIdx] = mountLocalInput(clean, false)
                if (isFlaggedInput) i++
            }
        }

        const stdoutChunks: string[] = []
        const stderrChunks: string[] = []

        const onLog = ({ type, message }: FFmpegLogData) => {
            if (type === "stdout") {
                stdoutChunks.push(message)
                log(message)
            } else if (type === "stderr") {
                ;(joint_out ? stdoutChunks : stderrChunks).push(message)
                log(message)
            } else console.warn("unknown log type", type, message)
        }

        const onProgress = General.ShowLogs.FFMpeg
            ? ({ progress, time }: FFmpegProgressData) => log(progress, time)
            : undefined

        const lastArg = args.at(-1) ?? ""
        const hasOutputFile =
            mode === "ffmpeg" && !!lastArg && !lastArg.startsWith("-") && !lastArg.includes(":")

        let mountedEntries: FFmpegMountTask[] = []
        let mounted = false
        let code = 1

        try {
            mountedEntries = mountTasks.size > 0 ? await Promise.all(mountTasks.values()) : []
            if (mountedEntries.length > 0) {
                await ff.createDir("/input").catch(() => {})
                await ff.mount(FFFSType.WORKERFS, { blobs: mountedEntries }, "/input")
                mounted = true
            }

            log(`running ${mode} command`, args)

            ff.on("log", onLog)
            if (onProgress) ff.on("progress", onProgress)

            try {
                code = mode === "ffmpeg" ? await ff.exec(args) : await ff.ffprobe(args)
            } catch (crash) {
                // a crashed/OOM wasm instance stays broken: throw it away so the next call reloads
                ff.terminate()
                loadPromise = null
                ffmpeg = undefined
                throw crash
            } finally {
                ff.off("log", onLog)
                if (onProgress) ff.off("progress", onProgress)
            }

            if (code !== 0) {
                log(`${mode} command failed with code ${code}`)
            } else if (hasOutputFile) {
                const outData = await ff.readFile(lastArg)
                // drop ffmpeg's copy BEFORE doing anything else
                await ff.deleteFile(lastArg).catch(() => {})

                const bytes = (typeof outData === "string" ? textEncoder.encode(outData) : outData) as Uint8Array<ArrayBuffer>

                if (useNativeFS) {
                    log(`writing file ${lastArg} from ffmpeg to NativeFS`)
                    // only copy if the view doesn't cover its whole buffer
                    const transferable =
                        bytes.byteOffset === 0 && bytes.byteLength === bytes.buffer.byteLength
                            ? bytes
                            : bytes.slice()
                    await NativeFS("writeFile", { name: lastArg, data: transferable }, [transferable.buffer])
                } else {
                    log(`storing ${lastArg} as Blob (${bytes.byteLength} bytes)`)
                    MEMFS.Set({ Name: lastArg, Blob: new Blob([bytes], { type: mimeOf(lastArg) }) })
                    // 0-byte placeholder so yt-dlp can stat/rename it
                    pyodide.FS.writeFile(`${outPrefix}${lastArg}`, new Uint8Array(0))
                }
            }
        } finally {
            // runs on success AND failure so nothing leaks in the wasm heap
            mountTasks.clear()
            mountedEntries = []

            if (mounted) {
                await ff.unmount("/input").catch(() => {})
                await ff.deleteDir("/input").catch(() => {})
            }

            if (hasOutputFile) await ff.deleteFile(lastArg).catch(() => {})

            const dirEntries = await ff.listDir("/").catch(() => [])
            await Promise.all(
                dirEntries
                    .filter((e) => !e.isDir && e.name !== "." && e.name !== "..")
                    .map((e) => ff.deleteFile(`/${e.name}`).catch(() => {}))
            )
        }

        log("FFMpeg command finished")
        return [stdoutChunks.join(""), stderrChunks.join(""), code] as const
    } catch (err) {
        const e = err as Error
        console.warn("[FFmpeg]", e, e.toString())
        throw e
    }
}