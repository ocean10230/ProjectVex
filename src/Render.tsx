import { render } from 'preact'
import { X } from 'lucide-react'

import { VideoData } from 'hooks/utilities/VideoData'
import { ConsoleContext } from 'hooks/utilities/Console'
import ThemeContext from 'hooks/themes/Display'
import PreferenceContext from 'hooks/preferences/Youtube'

import { App } from 'frontend/App'
import Notify from 'components/Notify'

import { General, Messages } from 'src/Config'
import 'frontend/styles/style.css'

render(<App />, document.getElementById('app')!)

// --- Precompiled Constants & Lookup Tables ---
const SPEED_REGEX = /([\d.]+)\s*([KMG]?i?B)\/s/i
const PROGRESS_REGEX = /(\d+(?:\.\d+)?)%\s+of\s+~?\s*(\S+).*?at\s+(\S+)/
const MERGE_REGEX = /formats into "([^"]+)"/

const MULTIPLIERS: Record<string, number> = {
    B: 1,
    KB: 1e3, KIB: 1024,
    MB: 1e6, MIB: 1024 ** 2,
    GB: 1e9, GIB: 1024 ** 3,
}

const SPEED_UNITS = ['B/s', 'KB/s', 'MB/s', 'GB/s'] as const

const FORWARDED_MESSAGES = new Set([
    Messages.IframePosition,
    Messages.IframeScale,
    Messages.ClosePopup,
    Messages.StopDownload,
    Messages.DownloadVideo,
    Messages.PreloadFFmpeg,
    Messages.NativeFSSetting,
])

const progressController = {
    currentProgress: 0,
    targetProgress: 0,
    lastRenderedProgress: -1,
    lastSpeedUpdate: 0,
    speedQueue: [] as Array<{ time: number; bps: number }>,
    rafId: 0,
    active: false,

    parseSpeed(raw: string): number {
        const match = SPEED_REGEX.exec(raw)
        if (!match) return 0
        return parseFloat(match[1]) * (MULTIPLIERS[match[2].toUpperCase()] ?? 1)
    },

    formatSpeed(bytesPerSec: number): string {
        if (bytesPerSec <= 0) return '0 B/s'
        let idx = 0
        let val = bytesPerSec
        while (val >= 1000 && idx < SPEED_UNITS.length - 1) {
            val /= 1000
            idx++
        }
        return `${val.toFixed(idx === 0 ? 0 : 1)} ${SPEED_UNITS[idx]}`
    },

    pushSample(progress: number, rawSpeed: string, size: string) {
        const now = performance.now()
        if (progress < this.targetProgress - 15) {
            this.currentProgress = progress
            this.speedQueue = []
            this.lastSpeedUpdate = 0
        }
        this.targetProgress = progress

        const bps = this.parseSpeed(rawSpeed)
        if (bps > 0) {
            this.speedQueue.push({ time: now, bps })
        }

        while (this.speedQueue.length > 0 && now - this.speedQueue[0].time > 1000) {
            this.speedQueue.shift()
        }

        const shouldUpdateSpeed = this.lastSpeedUpdate === 0 || now - this.lastSpeedUpdate >= 1000
        if (shouldUpdateSpeed) {
            let avgBps = 0
            if (this.speedQueue.length > 0) {
                for (let i = 0; i < this.speedQueue.length; i++) avgBps += this.speedQueue[i].bps
                avgBps /= this.speedQueue.length
            }

            this.lastSpeedUpdate = now
            ConsoleContext.getState().SetProgress({
                Size: size,
                Speed: avgBps > 0 ? this.formatSpeed(avgBps) : rawSpeed,
                Status: 1,
            })
        } else {
            ConsoleContext.getState().SetProgress({
                Size: size,
                Status: 1,
            })
        }

        if (!this.active) this.startLoop()
    },

    startLoop() {
        this.active = true
        let lastTime = performance.now()

        const tick = (now: number) => {
            if (!this.active) return

            const dt = Math.min((now - lastTime) / 1000, 0.1)
            lastTime = now

            const diff = this.targetProgress - this.currentProgress
            if (Math.abs(diff) > 0.05) {
                this.currentProgress += diff * Math.min(1, dt * 4.5)
                const rounded = Math.round(this.currentProgress * 10) / 10

                // Only trigger Zustand state updates if the visible number actually changed
                if (rounded !== this.lastRenderedProgress) {
                    this.lastRenderedProgress = rounded
                    ConsoleContext.getState().SetProgress({ Progress: rounded })
                }

                this.rafId = requestAnimationFrame(tick)
            } else {
                this.active = false
            }
        }

        this.rafId = requestAnimationFrame(tick)
    },

    stop(finalProgress?: number) {
        this.active = false
        cancelAnimationFrame(this.rafId)
        this.speedQueue = []
        this.lastSpeedUpdate = 0
        if (finalProgress !== undefined) {
            this.currentProgress = finalProgress
            this.targetProgress = finalProgress
            this.lastRenderedProgress = finalProgress
        }
    }
}

// --- Message Routing ---
let respond: MessagePort | undefined

const HandleMessageFromBackend = (e: MessageEvent) => {
    const message = e.data
    if (!message || typeof message !== 'object') return

    if (General.ShowLogs.Messages) console.log('Background->Frontend')

    const Console = ConsoleContext.getState()

    switch (message.type) {
        case Messages.VideoURL:
            VideoData.getState().setURL(message.dlurl)
            if (General.ShowLogs.Frontend) console.info('[Frontend] received video URL')
            break

        case Messages.VideoDownloaded:
            progressController.stop(100)
            Console.SetProgress({ Progress: 100, Status: 2 })
            Console.Add('download.downloadedToSystem')
            break

        case Messages.Console:
            handleConsoleMessage(message.text, Console)
            break

        case Messages.PushVideoQuality:
            VideoData.setState(prev => ({
                Qualities: [...prev.Qualities, {
                    type: 'video',
                    resolution: message.resolution,
                    size: message.size,
                    id: message.id,
                    extension: message.extension || 'mp4',
                }]
            }))
            break

        case Messages.PushAudioQuality:
            VideoData.setState(prev => ({
                Qualities: [...prev.Qualities, {
                    type: 'audio',
                    bitrate: message.bitrate,
                    size: message.size,
                    id: message.id,
                    extension: message.extension,
                }]
            }))
            break

        case Messages.RuntimeInitialization:
            VideoData.setState({ pyodide_loaded: true })
            break
    }
}

function resolveLogEntry(text: string): [string, Record<string, string | number>?] {
    const exactMap: Record<string, string> = {
        "[Worker] Intiailizing download worker...": "download.logs.initializingWorker",
        "[Worker] Patching stuff": "download.logs.patchingRuntime",
        "[Worker] Loading Python": "download.logs.loadingPython",
        "[Worker] Loading cryptography and HTTP proxy libraries...": "download.logs.loadingCryptoProxy",
        "[Worker] Fully initialized python runtime": "download.logs.pythonInitialized",
        "[Worker] Setting globals and handlers...": "download.logs.settingGlobals",
        "[FFmpeg] Decompressing and loading FFMpeg": "download.logs.loadingFFmpeg",
        "[FFmpeg] Loaded FFMpeg": "download.logs.loadedFFmpeg",
        "[Pyodide] Adding custom challenge solver...": "download.logs.addingChallengeSolver",
        "[Pyodide] Requesting JS challenge handler...": "download.logs.requestingChallengeHandler",
    }

    if (exactMap[text]) return [exactMap[text]]

    const libMatch = /^\[Worker\] Loading library (.+)$/.exec(text)
    if (libMatch) return ["download.logs.loadingLibrary", { name: libMatch[1] }]

    const nativeFSMatch = /^\[Worker\] Using direct NativeFS streaming at (.+)$/.exec(text)
    if (nativeFSMatch) return ["download.logs.directNativeFS", { folder: nativeFSMatch[1] }]

    const fatalMatch = /^\[IFrame\] Fatal error: ([\s\S]+)$/.exec(text)
    if (fatalMatch) return ["download.logs.fatalError", { error: fatalMatch[1] }]

    const retryPyodideMatch = /^\[Worker\] Dynamic module load failed, retrying Pyodide initialization \((\d+)\/(\d+)\)\.\.\.$/.exec(text)
    if (retryPyodideMatch) return ["download.logs.retryingPyodide", { attempt: retryPyodideMatch[1], max: retryPyodideMatch[2] }]

    return [text]
}

function handleConsoleMessage(text: string, Console: ReturnType<typeof ConsoleContext.getState>) {
    if (text.includes("https://github.com/yt-dlp/yt-dlp/wiki/FAQ#how-do-i-pass-cookies-to-yt-dlp")) {
        progressController.stop()
        Notify('download.authRequiredNotify', X)
        Console.SetProgress({ Status: 3, Processing: 'download.authError' })
        Console.Add('download.logs.workerUnknownError')
        return
    }
    
    if (text.includes('dynamic module does not define module export function')) {
        progressController.stop()
        Notify('download.moduleLoadErrorNotify', X)
        Console.SetProgress({ Status: 3, Processing: 'download.moduleLoadError' })
        Console.Add('download.logs.moduleLoadError')
        return
    }

    if (text.includes('Error') && text.includes('pyodide')) {
        progressController.stop()
        Notify('download.unknownErrorNotify', X)
        Console.SetProgress({ Status: 3, Processing: 'download.unknownError' })
        Console.Add('download.logs.workerUnknownError')
        return
    }

    if (text.includes('Confirm you are on the latest version')) {
        progressController.stop()
        Notify('download.outdatedNotify', X)
        Console.SetProgress({ Status: 3, Processing: 'download.outdatedLibraries' })
        Console.Add('download.logs.outdatedWorker')
        return
    }

    const lower = text.toLowerCase()
    const hasPyodide = lower.includes('pyodide')
    const isDownload = text.includes('[download]')

    if (!hasPyodide && !isDownload) {
        const [entryText, entryParams] = resolveLogEntry(text)
        Console.Add(entryText, entryParams)
        return
    }

    if (lower.includes('merger')) {
        const isAudio = VideoData.getState().selected_media
        progressController.stop(100)
        Console.SetProgress({
            Progress: 100,
            Processing: isAudio ? 'download.postProcessingAudio' : 'download.mergingFiles',
            Status: 1,
        })
        const target = MERGE_REGEX.exec(text)?.[1] ?? 'output'
        if (isAudio) Console.Add('download.logs.postProcessingAudio')
        else Console.Add('download.logs.mergingInto', { target })
        return
    }

    if (isDownload) {
        if (text.includes('Destination:')) {
            progressController.stop(0)
            const file = text.split('Destination:')[1].trim()
            const cleanFile = file.replaceAll(`${General.OutputFolder}/`, '')
            Console.Add('download.logs.downloadingFile', { file: cleanFile, folder: General.OutputFolder })
            Console.SetProgress({
                Progress: 0,
                Processing: text.includes('mp4') ? 'download.downloadingVideo' : 'download.downloadingAudio',
                Status: 1,
            })
            return
        }

        const match = PROGRESS_REGEX.exec(text)
        if (match)
            progressController.pushSample(parseFloat(match[1]), match[3], match[2])
        
    }
}

window.addEventListener('message', (event: MessageEvent) => {
    const { data } = event
    if (!data) return

    if (data === 'content_init' && event.ports[0]) {
        if (respond) {
            respond.removeEventListener('message', HandleMessageFromBackend)
            respond.close()
        }

        respond = event.ports[0]
        respond.addEventListener('message', HandleMessageFromBackend)
        respond.start()

        respond.postMessage({
            type: Messages.IframePosition,
            Position: ThemeContext.getState().Position,
        })

        respond.postMessage({
            type: Messages.IframeScale,
            Scale: ThemeContext.getState().Scale,
        })

        if (PreferenceContext.getState().FFmpegLoadMode === "on_load")
            respond.postMessage({ type: Messages.PreloadFFmpeg })
        
        return
    }

    if (typeof data === 'object' && FORWARDED_MESSAGES.has(data.type))
        respond?.postMessage(data)
})