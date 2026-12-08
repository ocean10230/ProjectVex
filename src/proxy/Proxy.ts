import { GetPyodide } from "src/downloader/helper/Pyodide"
import { General } from "src/Config"
import { GetAssets, GetDecompressedModule } from "src/downloader/utility/Assets"
import { NativeFS } from "src/downloader/utility/NativeFS"
import { Debugger } from "src/downloader/helper/Debug"

interface FFmpegCoreModule {
    FS: any
    WORKERFS: any
    exec: (...args: string[]) => number
    ffprobe: (...args: string[]) => number
    setLogger: (cb: (data: { type: string; message: string }) => void) => void
    setProgress: (cb: (data: { progress: number; time: number }) => void) => void
    reset: () => void
}

type CreateFFmpegCore = (opts: {
    mainScriptUrlOrBlob: string
    locateFile: (path: string, prefix: string) => string
}) => Promise<FFmpegCoreModule>

let corePromise: Promise<FFmpegCoreModule> | null = null
let cachedFactory: CreateFFmpegCore | null = null
let deviceMajor = 64

export const Config = {
    DisableUnlink: false,
    Debug: new Debugger("FFMpeg"),
    // True when the user picked a folder. The handle itself lives in the content
    // script (youtube.com origin); file I/O is proxied through NativeFS().
    UseNativeFS: false,
}

const DATA_URL_RE = /^data:_data\/([a-zA-Z]*)base64,([^"]*)/

const log = (...args: unknown[]) => {
    if (General.ShowLogs.FFMpeg) console.log("[FFMpeg]", ...args)
}

const stripFileScheme = (p: string) => (p.startsWith("file:") ? p.slice(5) : p)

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

const loadCoreFactory = async (coreURL: string): Promise<CreateFFmpegCore> => {
    if (cachedFactory) return cachedFactory

    // Works in both classic workers (importScripts) and module workers (dynamic import)
    if (typeof (self as any).importScripts === "function") {
        ;(self as any).importScripts(coreURL)
        cachedFactory = (self as any).createFFmpegCore
    } else {
        const mod = await import(/* @vite-ignore */ coreURL)
        cachedFactory = mod.default ?? (self as any).createFFmpegCore
    }

    if (!cachedFactory) {
        throw new Error("createFFmpegCore factory was not exposed by ffmpeg-core.js")
    }
    return cachedFactory
}

const LoadFFMpegCore = (): Promise<FFmpegCoreModule> => {
    if (!corePromise) {
        corePromise = (async () => {
            log("loading core directly in worker")
            Config.Debug.Log("Decompressing and loading FFMpeg")

            const coreURL = GetAssets("/libs/ffmpeg/ffmpeg-core.js")
            const [factory, wasmURL] = await Promise.all([
                loadCoreFactory(coreURL),
                GetDecompressedModule("/libs/ffmpeg/ffmpeg-core.wasm.br"),
            ])

            const core = await factory({
                mainScriptUrlOrBlob: coreURL,
                locateFile: (path: string) => {
                    if (path.endsWith(".wasm")) return wasmURL as string
                    return GetAssets(`/libs/ffmpeg/${path}`)
                },
            })

            log("loaded core")
            Config.Debug.Log("Loaded FFMpeg")
            return core
        })().catch((err) => {
            corePromise = null
            throw err
        })
    }
    return corePromise
}

/**
 * Registers a character device in Emscripten's FS that streams write() syscalls
 * directly to NativeFS chunk-by-chunk, preventing Wasm linear memory from ballooning.
 */
const mountNativeStreamOutput = (
    FS: any,
    devicePath: string,
    targetFilename: string,
    pendingWrites: Promise<unknown>[],
    state: { hasSeekedBackward: boolean }
) => {
    let cursor = 0
    let maxWritten = 0
    const dev = FS.makedev(deviceMajor++, 0)

    FS.registerDevice(dev, {
        open() {
            cursor = 0
            maxWritten = 0
        },
        write(_stream: any, buffer: Uint8Array, offset: number, length: number) {
            if (length <= 0) return 0

            if (cursor < maxWritten) {
                state.hasSeekedBackward = true
            }

            // Copy only this small syscall buffer slice (typically 32KB-64KB) out of Wasm HEAPU8
            const chunk = buffer.slice(offset, offset + length)
            const writePos = cursor
            cursor += length
            if (cursor > maxWritten) maxWritten = cursor

            // Serialize NativeFS chunk writes in order so out-of-order IPC never corrupts offsets
            const prev = pendingWrites.at(-1) ?? Promise.resolve()
            const next = prev.then(() =>
                NativeFS(
                    "writeChunk",
                    { name: targetFilename, offset: writePos, data: chunk },
                    [chunk.buffer as ArrayBuffer]
                )
            )
            pendingWrites.push(next)
            return length
        },
        llseek(_stream: any, offset: number, whence: number) {
            if (whence === 0) cursor = offset // SEEK_SET
            else if (whence === 1) cursor += offset // SEEK_CUR
            else if (whence === 2) cursor = maxWritten + offset // SEEK_END
            return cursor
        },
    })

    FS.mkdev(devicePath, 0o666, dev)
}

/**
 * Injects "-movflags frag_keyframe+empty_moov" right before the output filename for MP4
 * targets so FFmpeg writes sequential forward-only chunks without seeking back to byte 0.
 */
const applyFragmentedMp4Flags = (args: string[], outputFilename: string) => {
    if (!outputFilename.toLowerCase().endsWith(".mp4")) return
    if (args.includes("-movflags")) return

    const outIdx = args.length - 1
    if (outIdx >= 1) {
        args.splice(outIdx, 0, "-movflags", "frag_keyframe+empty_moov")
    }
}

export async function Bridge(mode: "ffmpeg" | "ffprobe", rawArgs: unknown[], joint_out: boolean) {
    let core: FFmpegCoreModule | null = null
    let inputMounted = false
    let streamDevicePath: string | null = null

    try {
        const [loadedCore, pyodide] = await Promise.all([LoadFFMpegCore(), GetPyodide()])
        if (!pyodide || !loadedCore) return
        core = loadedCore

        const { FS } = core
        const args = rawArgs.map(String)
        const useNativeFS = Config.UseNativeFS
        const outPrefix = `${General.OutputFolder}/`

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
                    mountTasks.set(
                        basename,
                        NativeFS<File>("getFile", { name: basename }).then((file) => ({
                            name: basename,
                            data: file,
                        }))
                    )
                } else {
                    log(`mounting ${cleanPath} from Pyodide into /input/${basename} (zero-copy)`)
                    const view = pyodide.FS.readFile(cleanPath)
                    const blob = new Blob([view as BlobPart])

                    if (
                        unlinkFromPyodide &&
                        !Config.DisableUnlink &&
                        !cleanPath.endsWith(".m4a") &&
                        !cleanPath.endsWith(".webm")
                    ) {
                        pyodide.FS.unlink(cleanPath)
                    }

                    mountTasks.set(basename, Promise.resolve({ name: basename, data: blob }))
                }
            }

            return `/input/${basename}`
        }

        let nativeOutputFilename: string | null = null
        const pendingChunkWrites: Promise<unknown>[] = []
        const streamState = { hasSeekedBackward: false }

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

                    if (clean.includes("://")) {
                        cleanedArgs.push(mountRemoteInput(clean))
                    } else if (clean.startsWith("/")) {
                        cleanedArgs.push(mountLocalInput(clean, true))
                    } else {
                        cleanedArgs.push(clean)
                    }
                    continue
                }

                cleanedArgs.push(arg)
            }

            args.length = 0
            args.push(...cleanedArgs)

            const lastIdx = args.length - 1
            if (lastIdx >= 0 && !args[lastIdx].startsWith("-")) {
                const outArg = stripFileScheme(args[lastIdx])
                const outBasename = outArg.startsWith(outPrefix)
                    ? outArg.slice(outArg.lastIndexOf("/") + 1)
                    : outArg

                if (useNativeFS && !outBasename.includes(":")) {
                    nativeOutputFilename = outBasename
                    FS.mkdirTree("/output")
                    streamDevicePath = `/output/${outBasename}`

                    mountNativeStreamOutput(
                        FS,
                        streamDevicePath,
                        outBasename,
                        pendingChunkWrites,
                        streamState
                    )

                    args[lastIdx] = streamDevicePath
                    applyFragmentedMp4Flags(args, outBasename)
                } else {
                    args[lastIdx] = outBasename
                }
            }
        } else {
            for (let i = 0; i < args.length; i++) {
                const isFlaggedInput = args[i] === "-i" && i + 1 < args.length
                const targetIdx = isFlaggedInput ? i + 1 : i
                const candidate = args[targetIdx]

                if (!isFlaggedInput && !candidate.startsWith(outPrefix) && !candidate.startsWith("file:")) {
                    continue
                }

                const clean = stripFileScheme(candidate)
                if (clean.startsWith(outPrefix)) {
                    args[targetIdx] = mountLocalInput(clean, false)
                }

                if (isFlaggedInput) i++
            }
        }

        // Mount all resolved Blobs/Files via WORKERFS so FFmpeg reads inputs in small chunks
        const mountedEntries = mountTasks.size > 0 ? await Promise.all(mountTasks.values()) : []
        if (mountedEntries.length > 0) {
            FS.mkdirTree("/input")
            FS.mount(core.WORKERFS, { blobs: mountedEntries }, "/input")
            inputMounted = true
        }

        log(`running ${mode} command`, args)

        const stdoutChunks: string[] = []
        const stderrChunks: string[] = []

        core.setLogger(({ type, message }) => {
            if (type === "stdout") {
                stdoutChunks.push(message)
                log(message)
            } else if (type === "stderr") {
                ;(joint_out ? stdoutChunks : stderrChunks).push(message)
                log(message)
            } else {
                console.warn("unknown log type", type, message)
            }
        })

        core.setProgress(({ progress, time }) => {
            if (General.ShowLogs.FFMpeg) log(progress, time)
        })

        let code = 1
        try {
            code = mode === "ffmpeg" ? core.exec(...args) : core.ffprobe(...args)
        } finally {
            core.setLogger(() => {})
            core.setProgress(() => {})
        }

        // Wait for all queued NativeFS chunk writes to flush to disk
        if (pendingChunkWrites.length > 0) {
            await Promise.all(pendingChunkWrites)
            if (nativeOutputFilename) {
                await NativeFS("closeFile", { name: nativeOutputFilename }).catch(() => {})
            }
        }

        if (code !== 0) {
            log(`${mode} command failed with code ${code}`)
        } else if (mode === "ffmpeg" && !useNativeFS) {
            // MEMFS fallback when NativeFS is not enabled
            const lastArg = args.at(-1) ?? ""
            if (lastArg && !lastArg.startsWith("-") && !lastArg.includes(":")) {
                const outData: Uint8Array = FS.readFile(lastArg)
                const pyodideOut = `${outPrefix}${lastArg}`
                log(`moving file ${lastArg} from ffmpeg to pyodide (${pyodideOut})`)
                pyodide.FS.writeFile(pyodideOut, outData)
                FS.unlink(lastArg)
            }
        }

        // Release Blob references immediately
        mountTasks.clear()
        mountedEntries.length = 0

        log("FFMpeg command finished")
        return [stdoutChunks.join(""), stderrChunks.join(""), code] as const
    } catch (err) {
        const e = err as Error
        console.warn("[FFMpeg]", e, e.toString())
        throw e
    } finally {
        if (core) {
            const { FS } = core
            if (inputMounted) {
                try {
                    FS.unmount("/input")
                    FS.rmdir("/input")
                } catch {}
            }
            if (streamDevicePath) {
                try {
                    FS.unlink(streamDevicePath)
                } catch {}
            }
            // Sweep any stray root files in FFmpeg MEMFS
            try {
                for (const name of FS.readdir("/") as string[]) {
                    if (name === "." || name === "..") continue
                    const full = `/${name}`
                    const stat = FS.stat(full)
                    if (!FS.isDir(stat.mode)) FS.unlink(full)
                }
            } catch {}

            // If MEMFS mode grew the Wasm linear memory significantly (> 256MB),
            // drop the core reference so GC can reclaim the heap on the next run.
            try {
                const heapBytes = (core as any).HEAPU8?.buffer?.byteLength ?? 0
                if (heapBytes > 256 * 1024 * 1024) {
                    log(`releasing oversized FFmpeg Wasm heap (${Math.round(heapBytes / 1024 / 1024)} MB)`)
                    corePromise = null
                }
            } catch {}
        }
    }
}