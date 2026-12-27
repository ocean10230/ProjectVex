import { mountLocalInput, mountRemoteInput, mountTasks } from "../utility/handler/MountManager"
import { chunks, log, onLog, onProgress } from "core/helper/debug/FFMpeg"
import { parseFFmpegFlags } from "core/helper/FFmpegFlags"
import { GetAssets, GetDecompressedModule } from "core/utility/Assets"
import { MEMFS } from "core/utility/handler/memfsBridge"
import { NativeFS } from "core/utility/handler/NativeFS"
import { FFmpeg, FFFSType } from "@ffmpeg/ffmpeg"
import { GetPyodide } from "core/helper/Pyodide"
import { ToObjectURL } from "../utility/Blobs"
import { Debugger } from "core/helper/Debug"
import { General } from "src/Config"

import { mimeOf } from "core/utility/Mime"

const textEncoder = new TextEncoder()

let loadPromise: Promise<FFmpeg> | null = null
export let ffmpeg: FFmpeg | undefined

export const Config = {
    DisableUnlink: false,
    Debug: new Debugger("FFMpeg"),
    UseNativeFS: false,
    CustomFFmpegFlags: "",
    HasMuxerSettings: false,
}

export const FFmpegOutputs = {
    has: MEMFS.Has,
    url: MEMFS.URL,
    release: MEMFS.Release,
    rename: MEMFS.Rename,
    remove: MEMFS.Unlink,
}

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
export function Bridge(mode: "ffmpeg" | "ffprobe", rawArgs: unknown[], joint_out = false) {
    const run = queue.then(() => BridgeImpl(mode, rawArgs, joint_out))
    queue = run.catch(() => {})
    return run
}

async function BridgeImpl(mode: "ffmpeg" | "ffprobe", rawArgs: unknown[], joint_out: boolean) {
    chunks.out.length = 0
    chunks.err.length = 0

    try {
        const [ff, pyodide] = await Promise.all([LoadFFMpeg(), GetPyodide()])
        if (!pyodide || !ff) return

        const args = rawArgs.map(String)
        const useNativeFS = Config.UseNativeFS
        const outPrefix = `${General.OutputFolder}/`

        

        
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

    
        const lastArg = args.at(-1) ?? ""
        const hasOutputFile =
            mode === "ffmpeg" && !!lastArg && !lastArg.startsWith("-") && !lastArg.includes(":")

        if (hasOutputFile && Config.CustomFFmpegFlags) {
            if (Config.HasMuxerSettings) {
                Config.Debug.Warn("Refusing to apply custom FFmpeg flags on top of muxer settings")
            } else {
                const { safe, blocked } = parseFFmpegFlags(Config.CustomFFmpegFlags)
                if (blocked.length > 0) {
                    Config.Debug.Warn(`Filtered out incompatible FFmpeg flags: ${blocked.join(", ")}`)
                }
                if (safe.length > 0) {
                    args.splice(args.length - 1, 0, ...safe)
                }
            }
        }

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

            const handleLog = (data: FFmpegLogData) => onLog(data, joint_out)
            ff.on("log", handleLog)
            if (onProgress) ff.on("progress", onProgress)

            try {
                code = mode === "ffmpeg" ? await ff.exec(args) : await ff.ffprobe(args)
            } catch (crash) {
                ff.terminate()
                loadPromise = null
                ffmpeg = undefined
                throw crash
            } finally {
                ff.off("log", handleLog)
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
                    pyodide.FS.writeFile(`${outPrefix}${lastArg}`, new Uint8Array(0))
                }
            }
        } finally {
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
        return [chunks.out.join(""), chunks.err.join(""), code] as const
    } catch (err) {
        const e = err as Error
        console.warn("[FFmpeg]", e, e.toString())
        throw e
    }
}