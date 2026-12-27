import { General, InitializeConfig, Messages } from 'src/Config'

import { cleanYouTubeUrl } from 'src/functions/YouTube'
import { ProxyFetch, Response, SpawnWorker } from 'src/proxy/HttpWorker'
import { Config, Bridge, LoadFFMpeg, FFmpegOutputs } from 'core/core/FFmpeg'

import { NativeFS, SetNativeFSPort, OnNativeFSResponse } from 'core/utility/handler/NativeFS'
import { DynamicPromise } from 'core/utility/Promise'
import { MEMFS } from 'core/utility/handler/memfsBridge'
import { PatchWorker } from 'core/utility/Worker'

import { Debugger } from 'core/helper/Debug'
import { GetPyodide, ResetPyodide } from 'core/helper/Pyodide'

import { Download, InitGlobal, InitLibs } from './Pyodide'

export let Request: MessagePort
export const Debug = new Debugger("Worker")

export const Promises = {
    URL: DynamicPromise<string>(),
    Format: DynamicPromise<string>(),
    FileName: DynamicPromise<string | null>(),
    ExtraArgs: DynamicPromise<string | null>(),
    RemuxContainer: DynamicPromise<string | null>(),
    IsAudio: DynamicPromise<boolean>(),
    Evaluate: DynamicPromise<string>(),
    Settings: DynamicPromise<DownloaderSettings>()
}

const Receive = (event: MessageEvent<any>) => {
    let message = event.data

    if (General.ShowLogs.Messages)
        console.log("IFrame->Worker", message)

    switch (message.type) {
        case Messages.VideoURL:
            Promises.URL.Resolve(cleanYouTubeUrl(message.dlurl))
            break
        case Messages.ProxyResult:
            GetPyodide().then((Runtime) => Response?.Resolve(Runtime.toPy(message.response)))
           
            break
        case Messages.SandboxResult:
            Promises.Evaluate.Resolve(message.result)
            break
        case Messages.DownloadVideo:
            if (message.preloadFFmpeg) LoadFFMpeg().catch(() => {})
            Config.CustomFFmpegFlags = typeof message.customFFmpegFlags === "string" ? message.customFFmpegFlags.trim() : ""
            Config.HasMuxerSettings = Boolean(message.remuxContainer)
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

async function MainWorker() {
    Debug.Log("Loading Python")
    const pyodide = await GetPyodide()

    let IsAudio = false
    Promises.IsAudio.Promise.then((val) => { IsAudio = val })

    await InitLibs(pyodide)
    await InitGlobal(pyodide)
    await Download(pyodide)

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

        const blobURL = self.CurrentFileBlob 
            || pyodide.globals.get("output_object_url")
            || (MEMFS.Has(filename) && MEMFS.URL(filename) )
        
        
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
            if (!message.includes(InitializeConfig.DYNAMIC_MODULE_ERROR) || attempt > InitializeConfig.MAX_PYODIDE_RETRIES) throw e;
            Debug.Log(`Dynamic module load failed, retrying Pyodide initialization (${attempt}/${InitializeConfig.MAX_PYODIDE_RETRIES})...`)
            ResetPyodide()
            await new Promise(resolve => setTimeout(resolve, InitializeConfig.PYODIDE_RETRY_DELAY_MS))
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