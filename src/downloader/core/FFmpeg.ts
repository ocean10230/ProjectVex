import { FFmpeg, FFFSType } from "@ffmpeg/ffmpeg"
import { GetPyodide } from "src/downloader/helper/Pyodide"
import { General } from 'src/Config'
import { GetAssets, GetDecompressedModule } from "src/downloader/utility/Assets"
import { NativeFS } from "src/downloader/utility/NativeFS"
import { Debugger } from "src/downloader/helper/Debug"

let loadPromise: Promise<void> | null = null
export let ffmpeg: FFmpeg | undefined

export const Config = {
    DisableUnlink: false,
    Debug: new Debugger("FFMpeg"),
    // True when the user picked a folder. The handle itself lives in the content
    // script (youtube.com origin); file I/O is proxied through NativeFS().
    UseNativeFS: false
}

export const PatchWorker = () => {
    const NativeWorker = self.Worker

    function PatchedWorker(scriptURL: string, options = {}) {
        const opts = Object.assign({}, options, {type: 'classic'})
        return new NativeWorker(scriptURL, opts as any)
    }

    PatchedWorker.prototype = NativeWorker.prototype
    Object.setPrototypeOf(PatchedWorker, NativeWorker)
    self.Worker = PatchedWorker as any
}

const ReadBlob = (blob: Blob) => new Promise<Uint8Array>((resolve, reject) => {
    const fileReader = new FileReader()

    fileReader.onload = () => {
        const { result } = fileReader

        if (result instanceof ArrayBuffer) resolve(new Uint8Array(result))
        else resolve(new Uint8Array())
    }

    fileReader.onerror = (event) => {
        reject(Error(`File could not be read! Code=${event?.target?.error?.code || -1}`))
    }

    fileReader.readAsArrayBuffer(blob)
})

const FetchFile = async (file: string | URL | File | Blob) => {
    let data: ArrayBuffer | Uint8Array | number[]

    if (typeof file === "string")
        if (/data:_data\/([a-zA-Z]*)base64,([^"]*)/.test(file))
            data = atob(file.split(",")[1])
                .split("")
                .map((c) => c.charCodeAt(0))
        else
            data = await (await fetch(file)).arrayBuffer()
    else if (file instanceof URL)
        data = await (await fetch(file)).arrayBuffer()
    else if (file instanceof File || file instanceof Blob)
        data = await ReadBlob(file)
    else
        return new Uint8Array()


    return new Uint8Array(data)
}

const LoadFFMpeg = () => {
    if (!loadPromise) {
        loadPromise = (async () => {
            General.ShowLogs.FFMpeg && console.log("[ffmpeg] loading")
            ffmpeg = new FFmpeg()

            Config.Debug.Log("Decompressing and loading FFMpeg")
            const blob = await GetDecompressedModule("/libs/ffmpeg/ffmpeg-core.wasm.br")

            await ffmpeg.load({
                coreURL: GetAssets("/libs/ffmpeg/ffmpeg-core.js"),
                wasmURL: blob as string
            })

            General.ShowLogs.FFMpeg && console.log("[ffmpeg] loaded")
            Config.Debug.Log("Loaded FFMpeg")
        })()
    }
    return loadPromise
}

export async function Bridge(mode: "ffmpeg" | "ffprobe", args: any[], joint_out: boolean) {
    try {
        await LoadFFMpeg()

        let temp_count = 0
        const movedFromPyodide = new Set<string>()
        const copiedToProbe = new Set<string>()
        const writePromises: Promise<unknown>[] = []

        const pyodide = await GetPyodide()
        if (!pyodide || !ffmpeg) return

        const useNativeFS = Config.UseNativeFS
        const workerFSFiles: File[] = []
        const workerFSSeen = new Set<string>()

        // Ask the content script for a File snapshot of a file in the chosen folder.
        // File/Blob objects can cross origins; directory handles cannot.
        const queueNativeInput = async (basename: string) => {
            if (workerFSSeen.has(basename)) return
            workerFSSeen.add(basename)
            workerFSFiles.push(await NativeFS<File>("getFile", { name: basename }))
        }

        if (mode === "ffmpeg") {
            let is_input = false
            for (let [index, arg] of args.entries()) {
                if (arg === "-i") {
                    is_input = true
                    continue
                }
                if (is_input) {
                    let file = String(arg)
                    if (file.startsWith("file:")) file = file.slice(5)

                    if (file.includes("://")) {
                        const temp_name = `temp${temp_count}`
                        args[index] = temp_name
                        temp_count += 1
                        writePromises.push(FetchFile(file).then(data => ffmpeg!.writeFile(temp_name, data)))
                    } else if (file.startsWith("/")) {
                        const basename = file.split("/").pop()!

                        if (useNativeFS && file.startsWith(General.OutputFolder + "/")) {
                            args[index] = `/input/${basename}`
                            await queueNativeInput(basename)
                        } else {
                            args[index] = basename

                            if (!movedFromPyodide.has(file)) {
                                movedFromPyodide.add(file)
                                General.ShowLogs.FFMpeg && console.log(`moving file ${file} from pyodide to ffmpeg (${basename})`)
                                const data = pyodide.FS.readFile(file)
                                writePromises.push(ffmpeg.writeFile(basename, data))

                                if (!(file.includes("m4a") || file.includes("webm")))
                                    pyodide.FS.unlink(file)
                            }
                        }
                    }
                    is_input = false
                }
            }

            const lastIdx = args.length - 1
            if (lastIdx >= 0 && !String(args[lastIdx]).startsWith("-")) {

                let outArg = String(args[lastIdx])
                if (outArg.startsWith("file:")) outArg = outArg.slice(5)
                if (outArg.startsWith(General.OutputFolder + "/")) args[lastIdx] = outArg.split("/").pop()!
            }

            for (let i = 0; i < args.length; i++)
                if (args[i] === "-headers") {
                    args.splice(i, 2)
                    i--
                }

        } else if (mode === "ffprobe") {
            for (let i = 0; i < args.length; i++) {
                let candidate = String(args[i])
                const isNextArg = candidate === "-i" && i + 1 < args.length
                if (isNextArg) candidate = String(args[i + 1])
                else if (!candidate.startsWith(General.OutputFolder + "/") && !candidate.startsWith("file:")) continue

                const cleanPath = candidate.startsWith("file:") ? candidate.slice(5) : candidate
                if (cleanPath.startsWith(General.OutputFolder + "/")) {
                    const basename = cleanPath.split("/").pop()!
                    if (useNativeFS) {
                        const mapped = `/input/${basename}`
                        if (isNextArg) args[i + 1] = mapped
                        else args[i] = mapped

                        await queueNativeInput(basename)
                    } else {
                        if (isNextArg) args[i + 1] = basename
                        else args[i] = basename

                        if (!copiedToProbe.has(cleanPath)) {
                            copiedToProbe.add(cleanPath)
                            General.ShowLogs.FFMpeg && console.log(`moving file ${cleanPath} from pyodide to ffprobe (${basename})`)
                            writePromises.push(ffmpeg.writeFile(basename, pyodide.FS.readFile(cleanPath)))
                        }
                    }
                }
            }
        }

        if (workerFSFiles.length > 0) {
            await ffmpeg.createDir("/input").catch(() => {})
            await ffmpeg.mount(FFFSType.WORKERFS, { files: workerFSFiles }, "/input")
        }
        if (writePromises.length > 0) await Promise.all(writePromises)

        General.ShowLogs.FFMpeg && console.log(`running ${mode} command`, args)

        const stdoutChunks: string[] = []
        const stderrChunks: string[] = []

        const logcallback = ({ type, message }: { type: string; message: string }) => {
            switch (type) {
                case "stdout":
                    stdoutChunks.push(message)
                    General.ShowLogs.FFMpeg && console.log("[ffmpeg]", message)
                    break
                case "stderr":
                    if (joint_out)
                        stdoutChunks.push(message)
                    else
                        stderrChunks.push(message)

                    General.ShowLogs.FFMpeg && console.log("[FFMpeg]", message)
                    break
                default:
                    console.warn("unknown log type", type, message)
            }
        }
        ffmpeg.on("log", logcallback)

        const progresscallback = General.ShowLogs.FFMpeg
            ? ({ progress, time }: { progress: number; time: number }) => console.log("[FFMpeg]", progress, time)
            : undefined

        if (progresscallback) ffmpeg.on("progress", progresscallback)

        let code: number

        if (mode === "ffmpeg") code = await ffmpeg.exec(args)
        else code = await ffmpeg.ffprobe(args)

        ffmpeg.off("log", logcallback)
        if (progresscallback) ffmpeg.off("progress", progresscallback)

        if (workerFSFiles.length > 0) {
            await ffmpeg.unmount("/input").catch(() => {})
            await ffmpeg.deleteDir("/input").catch(() => {})
        }

        if (code !== 0) {
            General.ShowLogs.FFMpeg && console.log(`${mode} command failed with code ${code}`)
        } else if (mode === "ffmpeg") {
            const lastarg = String(args.at(-1) ?? "")
            if (lastarg && !lastarg.startsWith("-") && !lastarg.includes(":")) {
                const outData = await ffmpeg.readFile(lastarg)
                if (useNativeFS) {
                    General.ShowLogs.FFMpeg && console.log(`writing file ${lastarg} from ffmpeg to NativeFS`)
                    const bytes = typeof outData === "string" ? new TextEncoder().encode(outData) : outData
                    // Transfer the buffer instead of copying it (the output can be large).
                    await NativeFS("writeFile", { name: lastarg, data: bytes }, [bytes.buffer as ArrayBuffer])
                } else {
                    const pyodideOut = `${General.OutputFolder}/${lastarg}`
                    General.ShowLogs.FFMpeg && console.log(`moving file ${lastarg} from ffmpeg to pyodide (${pyodideOut})`)
                    pyodide.FS.writeFile(pyodideOut, outData)
                }
                await ffmpeg.deleteFile(lastarg)
            }
        }

        General.ShowLogs.FFMpeg && console.log("Deleting ffmpeg files")
        Config.Debug.Log("Deting temporary files from FFMpeg")

        const dirEntries = await ffmpeg.listDir("/")
        await Promise.all(
            dirEntries
                .filter(file => !file.isDir && file.name !== "." && file.name !== "..")
                .map(file => ffmpeg!.deleteFile("/" + file.name).catch(() => {}))
        )

        General.ShowLogs.FFMpeg && console.log("FFMpeg command finished")
        return [stdoutChunks.join(""), stderrChunks.join(""), code]
    } catch (err) {
        const e = err as Error
        console.warn("[FFMpeg]", e, e.toString())
        throw e
    }
}