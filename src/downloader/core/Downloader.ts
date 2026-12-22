import type { PyodideInterface } from 'pyodide'
import { General, Messages } from 'src/Config'
import { cleanYouTubeUrl } from 'src/functions/YouTube'
import { ProxyFetch, Response, SpawnWorker } from 'src/proxy/HttpWorker'
import { Debugger } from 'core/helper/Debug'
import { StandardHandler } from 'core/helper/logs/Pyodide'
import { GetAssets, GetDecompressedModule, GetWheel } from 'core/utility/Assets'
import { NativeFS, SetNativeFSPort, OnNativeFSResponse } from 'core/utility/NativeFS'
import { DynamicPromise } from 'core/utility/Promise'
import { GetPyodide, ResetPyodide } from 'core/helper/Pyodide'
import { Config, Bridge, LoadFFMpeg, PatchWorker, FFmpegOutputs, ffmpeg } from 'core/core/FFmpeg'

import PythonScript from "core/core/Download.py?raw"
import { MEMFS } from '../utility/memfsBridge'

const Debug = new Debugger("Worker")
const Promises = {
    URL: DynamicPromise<string>(),
    Format: DynamicPromise<string>(),
    FileName: DynamicPromise<string | null>(),
    ExtraArgs: DynamicPromise<string | null>(),
    RemuxContainer: DynamicPromise<string | null>(),
    IsAudio: DynamicPromise<boolean>(),
    Evaluate: DynamicPromise<string>(),
    Settings: DynamicPromise<DownloaderSettings>()

}

let Runtime: PyodideInterface
let Request: MessagePort

const Receive = (event: MessageEvent<any>) => {
    let message = event.data

    if (General.ShowLogs.Messages)
        console.log("IFrame->Worker", message)

    switch (message.type) {
        case Messages.VideoURL:
            Promises.URL.Resolve(cleanYouTubeUrl(message.dlurl))
            break
        case Messages.ProxyResult:
            Response?.Resolve(Runtime?.toPy(message.response))
            break
        case Messages.SandboxResult:
            Promises.Evaluate.Resolve(message.result)
            break
        case Messages.DownloadVideo:
            if (message.preloadFFmpeg) LoadFFMpeg().catch(() => {})
            Promises.Format.Resolve(message.format)
            Promises.FileName.Resolve(message.fileNameTemplate ?? null)
            Promises.ExtraArgs.Resolve(message.extraArgs ?? null)
            Promises.RemuxContainer.Resolve(message.remuxContainer ?? null)
            Promises.IsAudio.Resolve(Boolean(message.isAudio) || String(message.format || "").startsWith("worstvideo"))
            break
        case Messages.PreloadFFmpeg:
            LoadFFMpeg().catch(() => {})
            break
        case Messages.NativeFSSetting:
            Promises.Settings.Resolve({ useNativeFS: Boolean(message.useNativeFS) })
            break
        case Messages.NativeFSResponse:
            OnNativeFSResponse(message)
            break
    }
}

const DYNAMIC_MODULE_ERROR = "dynamic module does not define module export function"
const MAX_PYODIDE_RETRIES = 3
const PYODIDE_RETRY_DELAY_MS = 500

async function MainWorker() {
    Debug.Log("Loading Python")
    const wheelsPromise = Promise.all([ GetWheel(Debug, 'yt-dlp'), GetWheel(Debug, 'yt-dlp-ytse') ])
    const pyodide = await GetPyodide()

    let IsAudio = false
    Promises.IsAudio.Promise.then((val) => { IsAudio = val })

    // Library initialization
    {
        Runtime = pyodide
        pyodide.FS.mkdirTree("/usr/lib")
        pyodide.FS.mkdirTree("/lib/python3.12/site-packages/pyodide_http_fork")
        Request.postMessage({ type: Messages.RuntimeInitialization })
        Debug.Log("Loading cryptography and HTTP proxy libraries...")

        await Promise.all([
            ...["libcrypto.so", "libssl.so"].map(async f => {
                const decompressed = await GetDecompressedModule(`/libs/pyodide/openssl-1.1.1w/${f}.br`, "application/octet-stream", true)
                pyodide.FS.writeFile(`/usr/lib/${f}`, decompressed)
            }),
            ...["__init__.py", "_core.py", "_requests.py", "_streaming.py", "_urllib.py"].map(async f => pyodide.FS.writeFile(
                `/lib/python3.12/site-packages/pyodide_http_fork/${f}`,
                await (await fetch(GetAssets(`/libs/pyodide_http_fork/pyodide_http/${f}`))).text()
            )),
            pyodide.loadPackage(GetAssets(`/libs/pyodide/openssl-1.1.1w/ssl.whl`))
        ])

        await pyodide.loadPackage(await wheelsPromise)
        Debug.Log("Fully initialized python runtime")
    }

    // Global initialization
    {
        Debug.Log("Setting globals and handlers...")
        pyodide.globals.set("url", await Promises.URL.Promise)
        pyodide.globals.set("Destination", General.OutputFolder)
        pyodide.globals.set("DesiredFormat", Promises.Format.Promise)
        pyodide.globals.set("OutputTemplate", Promises.FileName.Promise)
        pyodide.globals.set("ExtraYTDLPArgs", Promises.ExtraArgs.Promise)
        pyodide.globals.set("DesiredRemuxFormat", Promises.RemuxContainer.Promise)
        pyodide.globals.set("IsAudioMode", Promises.IsAudio.Promise)

        pyodide.setStdin({error: true});
        pyodide.setStdout({raw: (byte) => StandardHandler(Debug, byte, "stdout")})
        pyodide.setStderr({raw: (byte) => StandardHandler(Debug, byte, "stderr")})
    }

    // NativeFS initialization & Execution
    {
        const nativeFSMountPromise = Promises.Settings.Promise.then((nativeFSConfig) => {
            if (nativeFSConfig.useNativeFS) {
                Config.UseNativeFS = true
                Debug.Log("Using direct NativeFS streaming at " + General.OutputFolder)
            }
        })

        Object.assign(self, {
            NativeFSActive: () => Config.UseNativeFS,
            NativeFSWriteChunk: (filename: string, offset: number, data: Uint8Array, truncate: boolean) => {
                const copy = new Uint8Array(data.byteLength)
                copy.set(data)
                return NativeFS("write", { name: filename, offset, data: copy, truncate }, [copy.buffer])
            },
            NativeFSClose: (filename: string) => NativeFS("close", { name: filename }),
            NativeFSRename: (oldName: string, newName: string) => NativeFS("rename", { oldName, newName }),
            NativeFSUnlink: (filename: string) => NativeFS("unlink", { name: filename }),
            NativeFSGetSize: (filename: string) => NativeFS<number>("size", { name: filename }),
            NativeFSStat: (filename: string) => NativeFS<[number, number] | null>("stat", { name: filename })
        })

        await pyodide.runPythonAsync(PythonScript)

        await Promise.race([
            nativeFSMountPromise,
            new Promise<void>(resolve => setTimeout(resolve, 5000))
        ])

        if (ffmpeg)
            await ffmpeg.terminate()
    }

    if (Config.UseNativeFS) {
        const files = await NativeFS<string[]>("list")
        const filename =
            files.find((f: string) => !f.endsWith(".part") && !f.endsWith(".ytdl") && (!IsAudio || /\.(mp3|m4a|opus|flac|wav|ogg|aac|webm)$/i.test(f)))
            ?? files.find((f: string) => !f.endsWith(".part") && !f.endsWith(".ytdl"))
            ?? files[0]

        return Request.postMessage({ type: Messages.VideoDownloaded, Name: filename })
    } else {
        const files = pyodide.FS.readdir(General.OutputFolder).filter((f: string) => f !== '.' && f !== '..' )
    
        const filename =
            files.find((f: string) => !f.endsWith(".part") && !f.endsWith(".ytdl") && (!IsAudio || /\.(mp3|m4a|opus|flac|wav|ogg|aac|webm)$/i.test(f)))
            ?? files.find((f: string) => !f.endsWith(".part") && !f.endsWith(".ytdl"))
            ?? files[0]

        const blobURL = self.CurrentFileBlob || pyodide.globals.get("output_object_url") || (
            MEMFS.Has(filename)
                ? MEMFS.URL(filename) 
                : (() => {
                    const fileBytes = pyodide.FS.readFile(General.OutputFolder + "/" + filename)
                    return URL.createObjectURL(
                        new Blob(
                            [ fileBytes as BlobPart ],
                            { type: "video/mp4" }
                        )
                    )
                })()
        )
        
        files.forEach(file => pyodide.FS.unlink(General.OutputFolder + "/" + file))
        Request.postMessage({ type: Messages.VideoDownloaded, blobURL, Name: filename })
        if (!MEMFS.Has(filename)) MEMFS.Clear()
    }

}

async function RunMainWorkerWithRetry() {
    Debug.Log("Patching stuff")
    self.FetchWithProxy = (Data) => ProxyFetch(Data, Request)
    PatchWorker()

    for (let attempt = 1; ; attempt++) {
        try {
            return void await MainWorker()
        } catch (e) {
            const message = e instanceof Error ? e.message : String(e)
            if (!message.includes(DYNAMIC_MODULE_ERROR) || attempt > MAX_PYODIDE_RETRIES) throw e;
            Debug.Log(`Dynamic module load failed, retrying Pyodide initialization (${attempt}/${MAX_PYODIDE_RETRIES})...`)
            ResetPyodide()
            await new Promise(resolve => setTimeout(resolve, PYODIDE_RETRY_DELAY_MS))
        }
    }
}

onmessage = event => {
    if (event.data === "init") {
        Request = event.ports[0]
        Request.onmessage = Receive
        Request.onmessageerror = (e) => Debug.Warn("[Worker] MessageError", e)
        SetNativeFSPort(Request)

        Config.Debug = new Debugger("FFMpeg", Request)
        Debug.SetLoggingPort(Request)
        Debug.Log("Intiailizing download worker...")

        {
            self.CreateWorker = SpawnWorker
            self.FFMpegBridge = Bridge
            self.FFmpegOutputs = FFmpegOutputs
            self.SetIsAudio = (b) => { Config.DisableUnlink = b }

            self.Sandbox = async (code) => {
                Promises.Evaluate = DynamicPromise()
                Request.postMessage({ type: Messages.Sandbox, code })
                return await Promises.Evaluate.Promise
            }
        }

        {
            self.AddResolution = (resolution, extension, size, id) => {
                if (!size || !extension) return
                const dimensions = resolution.split('x').map(Number)
                const shortSide = Math.min(...dimensions)
                if (isNaN(shortSide)) return
                Request.postMessage({
                    type: Messages.PushVideoQuality,
                    resolution: shortSide,
                    extension: extension.toLowerCase(),
                    size, id
                })
            }

            self.AddAudio = (bitrate, extension, size, id) => {
                if (isNaN(bitrate) || isNaN(size)) return
                Request.postMessage({ type: Messages.PushAudioQuality, bitrate, size, id, extension })
            }
        }

        RunMainWorkerWithRetry().catch(e => {
            Debug.Warn(`Error: \n${e.toString()}\n${e.stack}`)
            throw e
        })
    }
}