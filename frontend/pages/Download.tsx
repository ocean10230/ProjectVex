import { XCircle, Loader2, Check, CircleX, Monitor, Download, AudioLines, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'

import { FormatBytes } from 'functions/Format'
import { VideoData } from 'hooks/utilities/VideoData'
import { ConsoleContext } from 'hooks/utilities/Console'
import { UseHistory } from 'hooks/downloads/History'

import VideoPreviewCard from 'components/ui/pages/data/VideoPreviewCard'

import { Messages } from 'src/Config'
import { AnimatePresence, motion } from 'framer-motion'
import PreferenceContext from 'hooks/preferences/Youtube'
import Transition from 'motion/Transition'
import ThemeContext from 'hooks/themes/Display'

const handleReturnClick = () => {
    const { Status } = ConsoleContext.getState()

    if (Status === 2) window.postMessage({ type: Messages.ClosePopup }, "*")
    else window.postMessage({ type: Messages.StopDownload }, "*")
}

const GetConsoleIcon = (text: string) => {
    if (text.startsWith("[ffmpeg]")) return <svg xmlns="http://www.w3.org/2000/svg" className="icon" x="0" y="0" viewBox="0 0 70 70">
        <g transform="translate(5,5)">
            <path fill="none" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" d="M 0,0 20,0 0,20 0,40 40,0 60,0 0,60 20,60 60,20 60,40 40,60 60,60"/>
        </g>
    </svg>

    if (text.startsWith("[worker]")) return <Monitor className="icon" />
    if (text.startsWith("download")) return <Download className="icon" />
    if (text.includes("post-processing")) return <AudioLines className="icon" />
    if (text.endsWith("!")) return <Check className="icon" />
}

export function VideoDownloading() {
    const { t } = useTranslation()
    const logEndRef = useRef<HTMLDivElement>(null)
    const { selected_media, video, Qualities, selection_id } = VideoData()

    const { SaveHistory, CloseOnCompletion, UseCustomFileNameTemplate, FileNameTemplate, FFmpegLoadMode } = PreferenceContext()
    const Compacted = ThemeContext(state => state.Compacted)
    const logs = ConsoleContext()
    
    const history = UseHistory()

    useEffect(() => window.postMessage({
        type: Messages.DownloadVideo,
        format: selected_media,
        fileNameTemplate: UseCustomFileNameTemplate ? FileNameTemplate : null,
        preloadFFmpeg: FFmpegLoadMode === "on_download" || FFmpegLoadMode === "on_load",
    }, "*"), [])
    useEffect(() => logEndRef.current?.scrollIntoView({ behavior: "auto" }) , [logs.logs.length])

    useEffect(() => {
        if (logs.Status !== 2 || !video) return

        if (CloseOnCompletion) handleReturnClick()
        if (!SaveHistory) return

        const videoData = Qualities.find(q => q.id === selection_id)
        const thumbs = video.snippet.thumbnails
        const thumbnail =
            thumbs.standard?.url ||
            thumbs.high?.url ||
            thumbs.medium?.url ||
            thumbs.default?.url ||
            ""

        history.add({
            id: video.id,
            title: video.snippet.title,
            quality: videoData
                ? videoData.extension === "mp4"
                    ? `${videoData.resolution}p`
                    : `${Math.round(videoData.bitrate)}kbps`
                : t("common.unknown"),
            size: videoData ? FormatBytes(videoData.size) : logs.Size || "0 B",
            timestamp: Date.now(),
            thumbnail,
        })
    }, [logs.Status, SaveHistory])

    const sizeStr = logs.Size || ""
    const num = Math.round(parseFloat(sizeStr.match(/\d+(?:\.\d+)?/)?.[0] || "0"))
    const downloadedMB = ((logs.Progress / 100) * num).toFixed(0)

    return (
        <div className="flex flex-1 overflow-hidden w-full h-full">

            <div className="download">
                <div className="flex flex-col gap-2">
                    <VideoPreviewCard video={video} />

                    <div className="action">
                        
                        <div className="wrap">
                            {
                                logs.Status === 3 ? <X className="icon" /> :
                                logs.Status === 2 ? (
                                    <Check className="icon text-green-500" />
                                ) : (
                                    <Loader2 className="icon animate-spin" />
                                )
                            }

                            <p className="truncate">{logs.Status === 2 ? t("download.finished") : logs.Processing || t("download.preparing")}</p>
                            
                        </div>
                    </div>

                    <AnimatePresence>
                        {
                            logs.Status !== 2 &&
                            <motion.div
                                exit={{ opacity: 0, y: 10, filter: "blur(10px)" }}
                                transition={Transition}
                                className="status"
                            >
                                <div className="title">
                                    <span>{downloadedMB}/{num} MB</span>
                                    <span className="text-primary">{(logs.Progress || 0).toFixed(0)}%</span>
                                </div>

                                <div className="progress">
                                    <div 
                                        className="fill"
                                        style={{ width: `${logs.Progress || 0}%` }}
                                    />
                                </div>
                            </motion.div>
                        }
                    </AnimatePresence>
                </div>

                <button
                    className="my-0.5 accent"
                    disabled={(logs.Processing === t("download.mergingFiles") || logs.Processing.toLowerCase().includes("merging")) && logs.Status !== 2}
                    onClick={handleReturnClick}
                >
                    {logs.Status === 2 ? (
                        <>
                            <CircleX className="size-4 shrink-0" />
                            {t("download.closePopup")}
                        </>
                    ) : (
                        <>
                            <XCircle className="size-4 shrink-0" />
                            {t("download.cancelDownload")}
                        </>
                    )}
                </button>
            </div>

            <div className="logs">
                <div className="title">
                    <p>{t("download.debugLogs")}</p>
                </div>

                <div className="list">
                    {logs.logs.map((log, i) => (
                        <div key={i} className="item">
                            <span className="time">
                                {new Date(log.time).toTimeString().slice(0, 8)}
                            </span>
                            <span className="text">
                                {
                                    Compacted && GetConsoleIcon(log.text)
                                }
                                {" "}
                                {
                                    (Compacted
                                        ? log.text.replace(/^\[[^\]]+\]\s*/, "")
                                        : log.text
                                    ).replaceAll("-", "\u2011")
                                }
                            </span>
                        </div>
                    ))}

                    {(logs.Processing === t("download.downloadingVideo") || logs.Processing === t("download.downloadingAudio") || logs.Processing.includes("Download")) && 
                    
                    <div className="speed">
                        {t("download.downloadStatus", { speed: logs.Speed || "0 B/s" })}                
                    </div>}

                    <div ref={logEndRef} />
                </div>

            </div>

        </div>
    )
}