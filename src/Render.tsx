import { render } from 'preact'
import { X } from 'lucide-react'
import i18n from 'frontend/i18n'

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
    speedSamples: new Float64Array(8),
    sampleCount: 0,
    sampleIndex: 0,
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
        if (progress < this.targetProgress - 15) {
            this.currentProgress = progress
            this.sampleCount = 0
            this.sampleIndex = 0
        }
        this.targetProgress = progress

        const bps = this.parseSpeed(rawSpeed)
        if (bps > 0) {
            this.speedSamples[this.sampleIndex] = bps
            this.sampleIndex = (this.sampleIndex + 1) % 8
            if (this.sampleCount < 8) this.sampleCount++
        }

        let avgBps = 0
        if (this.sampleCount > 0) {
            for (let i = 0; i < this.sampleCount; i++) {
                avgBps += this.speedSamples[i]
            }
            avgBps /= this.sampleCount
        }

        ConsoleContext.getState().SetProgress({
            Size: size,
            Speed: avgBps > 0 ? this.formatSpeed(avgBps) : rawSpeed,
            Status: 1,
        })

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
        this.sampleCount = 0
        this.sampleIndex = 0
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
            Console.Add(i18n.t('download.downloadedToSystem'))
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
                    extension: 'mp4',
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

function handleConsoleMessage(text: string, Console: ReturnType<typeof ConsoleContext.getState>) {
    if (text.includes("ttps://github.com/yt-dlp/yt-dlp/wiki/FAQ#how-do-i-pass-cookies-to-yt-dlp")) {
        progressController.stop()
        Notify(i18n.t('download.authRequiredNotify'), X)
        Console.SetProgress({ Status: 3, Processing: i18n.t('download.authError') })
        Console.Add('[Worker] Unknown error')
        return
    }
    
    if (text.includes('Error') && text.includes('pyodide')) {
        progressController.stop()
        Notify(i18n.t('download.unknownErrorNotify'), X)
        Console.SetProgress({ Status: 3, Processing: i18n.t('download.unknownError') })
        Console.Add('[Worker] Unknown error')
        return
    }

    if (text.includes('Confirm you are on the latest version')) {
        progressController.stop()
        Notify(i18n.t('download.outdatedNotify'), X)
        Console.SetProgress({ Status: 3, Processing: i18n.t('download.outdatedLibraries') })
        Console.Add('[Worker] YT-DLP is outdated, please wait for update...')
        return
    }

    const lower = text.toLowerCase()
    const hasPyodide = lower.includes('pyodide')
    const isDownload = text.includes('[download]')

    if (!hasPyodide && !isDownload) {
        Console.Add(text)
        return
    }

    if (lower.includes('merger')) {
        const isAudio = VideoData.getState().selected_media
        progressController.stop(100)
        Console.SetProgress({
            Progress: 100,
            Processing: isAudio ? i18n.t('download.postProcessingAudio') : i18n.t('download.mergingFiles'),
            Status: 1,
        })
        const target = MERGE_REGEX.exec(text)?.[1] ?? 'output'
        Console.Add(isAudio ? 'Post-processing audio' : `Merging into "${target}"`)
        return
    }

    if (isDownload) {
        if (text.includes('Destination:')) {
            progressController.stop(0)
            const file = text.split('Destination:')[1].trim()
            const cleanFile = file.replaceAll(`${General.OutputFolder}/`, '')
            Console.Add(`Downloading ${cleanFile} to ${General.OutputFolder}`)
            Console.SetProgress({
                Progress: 0,
                Processing: text.includes('mp4') ? i18n.t('download.downloadingVideo') : i18n.t('download.downloadingAudio'),
                Status: 1,
            })
            return
        }

        const match = PROGRESS_REGEX.exec(text)
        if (match) {
            progressController.pushSample(parseFloat(match[1]), match[3], match[2])
        }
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
        if (PreferenceContext.getState().FFmpegLoadMode === "on_load") {
            respond.postMessage({ type: Messages.PreloadFFmpeg })
        }
        return
    }

    if (typeof data === 'object' && FORWARDED_MESSAGES.has(data.type)) {
        respond?.postMessage(data)
    }
})