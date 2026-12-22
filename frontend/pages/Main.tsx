import { Download, XCircle, Loader2, SlidersHorizontal } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'

import { FormatBytes } from 'functions/Format'
import FetchVideoInfo from 'functions/Video'

import QualitySelectorItem from 'components/ui/pages/QualitySelectorItem'
import Channel from 'components/ui/pages/data/Channel'
import VideoPreviewCard from 'components/ui/pages/data/VideoPreviewCard'

import { VideoData } from 'hooks/utilities/VideoData'
import Preferences from 'hooks/preferences/Youtube'
import { IsDevelopment } from 'hooks/utilities/Development'

import { HandleDownload } from 'functions/Download'
import { MOCK_QUALITIES, THUMBNAIL_VARIANTS } from 'components/static/Video'
import { FileTypeSwitch } from 'frontend/components/ui/pages/FileTypeSwitch'
import { ModalContext } from 'hooks/utilities/Modal'
import { AdvancedOptionsPrompt } from 'components/ui/prompt/AdvancedOptionsPrompt'

export function DownloadSidebar({ type, setType }: DownloadSidebarProps) {
    const { t } = useTranslation()
    const qualities = VideoData((state) => state.Qualities)
    const video = VideoData((state) => state.video)
    const defaultQuality = Preferences((state) => state.DefaultQuality)
    const useNativeFS = Preferences((state) => state.UseNativeFS)
    const allowHighResWithNativeFS = Preferences((state) => state.AllowHighResWithNativeFS)
    const allowLargeFilesWithNativeFS = Preferences((state) => state.AllowLargeFilesWithNativeFS)
    const disableUncommonFiltering = Preferences((state) => state.DisableUncommonFiltering)
    const setDownloadedQualityID = VideoData((state) => state.setDownloadedQualityID)
    const setSelectionId = VideoData((state) => state.setSelectionId)
    
    const [selectedVideoId, setSelectedVideoId] = useState<string>("")
    const [selectedAudioId, setSelectedAudioId] = useState<string>("")
    const [selectedThumbnailId, setSelectedThumbnailId] = useState<string>("")
    const [thumbnails, setThumbnails] = useState<ThumbnailItem[]>([])

    useEffect(() => {
        const videoId = video?.id
        if (!videoId) {
            setThumbnails([])
            return
        }

        let cancelled = false
        Promise.all(
            THUMBNAIL_VARIANTS.map(
                (v) =>
                    new Promise<ThumbnailItem | null>((resolve) => {
                        const url = `https://i.ytimg.com/vi/${videoId}/${v.id}.jpg`
                        const img = new Image()
                        img.onload = () => resolve(img.naturalWidth > 0 ? { ...v, url } : null)
                        img.onerror = () => resolve(null)
                        img.src = url
                    })
            )
        ).then((results) => {
            if (cancelled) return
            const available = results.filter((r): r is NonNullable<typeof r> => r !== null)
            setThumbnails(available)
            if (available.length > 0 && !available.some((t) => t.id === selectedThumbnailId)) {
                const pick = defaultQuality === "Lightest" ? available[available.length - 1] : available[0]
                setSelectedThumbnailId(pick.id)
            }
        })

        return () => {
            cancelled = true
        }
    }, [video?.id, defaultQuality])

    const allowHighRes = useNativeFS && allowHighResWithNativeFS
    const allowLargeFiles = useNativeFS && allowLargeFilesWithNativeFS
    const maxFileSize = 2147483648

    const videoQualities = useMemo(
        () => qualities
            .filter((q): q is VideoQuality =>
                q.type === "video" &&
                (disableUncommonFiltering || q.extension.toLowerCase() === "mp4") &&
                (allowHighRes || q.resolution <= 1080) &&
                (allowLargeFiles || q.size <= maxFileSize)
            )
            .sort((a, b) => b.resolution - a.resolution),
        [qualities, allowHighRes, allowLargeFiles, disableUncommonFiltering]
    )

    const audioQualities = useMemo(
        () => qualities
            .filter((q): q is AudioQuality =>
                q.type === "audio" &&
                (disableUncommonFiltering || ["m4a", "mp3", "aac"].includes(q.extension.toLowerCase())) &&
                (allowLargeFiles || q.size <= maxFileSize)
            )
            .sort((a, b) => b.bitrate - a.bitrate),
        [qualities, allowLargeFiles, disableUncommonFiltering]
    )

    useEffect(() => {
        if (videoQualities.length > 0 && !videoQualities.some(q => q.id === selectedVideoId)) {
            const pick = defaultQuality === "Lightest"
                ? videoQualities[videoQualities.length - 1]
                : videoQualities[0]
            setSelectedVideoId(pick.id)
        }
        if (audioQualities.length > 0 && !audioQualities.some(q => q.id === selectedAudioId)) {
            const pick = defaultQuality === "Lightest"
                ? audioQualities[audioQualities.length - 1]
                : audioQualities[0]
            setSelectedAudioId(pick.id)
        }
    }, [qualities, defaultQuality, disableUncommonFiltering])

    const currentQualities = type === "video" ? videoQualities : audioQualities
    const currentSelection = type === "thumbnail" ? selectedThumbnailId : type === "video" ? selectedVideoId : selectedAudioId
    const handleSelect = type === "thumbnail" ? setSelectedThumbnailId : type === "video" ? setSelectedVideoId : setSelectedAudioId

    useEffect(() => {
        if (!currentSelection || type === "thumbnail") return

        const format = type === "video"
            ? `${currentSelection}+ba[acodec^=mp4a]/${currentSelection}+ba[ext=m4a]/${currentSelection}+ba/${currentSelection}`
            : `worstvideo[ext=mp4]+${currentSelection}`

        setDownloadedQualityID(format)
        setSelectionId(currentSelection)
    }, [type, currentSelection])

    const navigate = useNavigate()
    const isLiveStream = video?.snippet?.liveBroadcastContent === "live"

    const openAdvancedModal = () => {
        const modal = ModalContext.getState()
        modal.SetContent({
            Title: t("modals.advancedOptions.title"),
            Content: <AdvancedOptionsPrompt type={type} />,
            CloseButton: true,
            Actions: [
                <button
                    key="cancel"
                    type="button"
                    className="btn secondary"
                    onClick={() => modal.SetDisplay(false)}
                >
                    {t("common.cancel")}
                </button>,
                <button
                    key="save"
                    type="submit"
                    form="vex-advanced-options-form"
                    className="accent"
                >
                    {t("common.save")}
                </button>,
            ],
        })
        modal.SetDisplay(true, false)
    }

    if (isLiveStream) {
        return (
            <div className="sidebar">
                <div className="wrapper">
                    <div className="flex-1 flex flex-col items-center justify-center text-center px-3 gap-1.5">
                        <p className="flex items-center gap-2 text-red-500 text-base font-semibold">
                            <XCircle className="size-5 shrink-0" />
                            <span>{t("main.liveStreamError")}</span>
                        </p>
                        <p className="text-xs text-muted">{t("main.liveStreamErrorDesc")}</p>
                    </div>

                    <button
                        disabled
                        className="w-full mt-3 accent shrink-0"
                    >
                        <Download className="size-4 shrink-0" />
                        <span>{t("main.download")}</span>
                    </button>
                </div>
            </div>
        )
    }

    return (
        <div className="sidebar">
            <div className="wrapper">
                <div className="flex items-center gap-1">
                    <FileTypeSwitch type={type} onChange={setType} />
                    <button
                        type="button"
                        className="p-1.5"
                        onClick={openAdvancedModal}
                        title={t("modals.advancedOptions.title")}
                    >
                        <SlidersHorizontal className="size-4" />
                    </button>
                </div>
                

                <div className="container">
                    <AnimatePresence mode="wait">
                        {type === "thumbnail" ? (
                            thumbnails.length < 1 ? (
                                <>
                                    <QualitySelectorItem index={0} onSelect={() => {}} isSkeleton={true} detail='' selected={false} resolution='' />
                                    <QualitySelectorItem index={0} onSelect={() => {}} isSkeleton={true} detail='' selected={false} resolution='' />
                                    <QualitySelectorItem index={0} onSelect={() => {}} isSkeleton={true} detail='' selected={false} resolution='' />
                                </>
                            ) : (
                                thumbnails.map((item, idx) => (
                                    <QualitySelectorItem
                                        index={thumbnails.length < 3 ? idx + Math.sin(idx) : idx}
                                        key={item.id}
                                        resolution={item.label}
                                        detail={item.detail}
                                        selected={selectedThumbnailId === item.id}
                                        onSelect={() => setSelectedThumbnailId(item.id)}
                                    />
                                ))
                            )
                        ) : currentQualities.length < 1 ? (
                            <>
                                <QualitySelectorItem index={0} onSelect={() => {}} isSkeleton={true} detail='' selected={false} resolution='' />
                                <QualitySelectorItem index={0} onSelect={() => {}} isSkeleton={true} detail='' selected={false} resolution='' />
                                <QualitySelectorItem index={0} onSelect={() => {}} isSkeleton={true} detail='' selected={false} resolution='' />
                                <QualitySelectorItem index={0} onSelect={() => {}} isSkeleton={true} detail='' selected={false} resolution='' />
                            </>
                        ) : (
                            currentQualities.map((item, idx) => {
                                const label = item.type === "video" ? item.resolution + "p" : `${Math.round(item.bitrate)} kbps`
                                const bytes = FormatBytes(item.size)

                                if (bytes === "N/A") return null
                                const detail = `${item.extension.toUpperCase()} • ${bytes}`

                                return (
                                    <QualitySelectorItem
                                        index={currentQualities.length < 3 ? idx + Math.sin(idx) : idx}
                                        key={item.id}
                                        resolution={label}
                                        detail={detail}
                                        selected={currentSelection === item.id}
                                        onSelect={() => handleSelect(item.id)}
                                    />
                                )
                            })
                        )}
                    </AnimatePresence>
                </div>

                <button 
                    onClick={() => {
                        if (type === "thumbnail") {
                            const picked = thumbnails.find((t) => t.id === selectedThumbnailId)
                            if (!picked) return
                            const baseName = (video?.snippet.title || video?.id || "thumbnail").replace(/[\\/:*?"<>|]/g, "_")
                            navigate("/download-thumbnail", {
                                state: {
                                    url: picked.url,
                                    label: picked.label,
                                    filename: `${baseName}_${picked.id}.jpg`,
                                },
                            })
                            return
                        }
                        HandleDownload(currentQualities, currentSelection, navigate)
                    }} 
                    disabled={!currentSelection}
                    className="w-full mt-3 accent shrink-0"
                >
                    <Download className="size-4 shrink-0" />
                    <span>{t("main.download")}</span>
                </button>
            </div>
        </div>
    )
}

export function RightPanel() {
    const video = VideoData((state) => state.video)
    const channel = VideoData((state) => state.channel)

    return (
        <div className="download">
            <div className="content">
                <VideoPreviewCard video={video} />
                <Channel channel={channel} />
            </div>
        </div>
    )
}

export function Main() {
    const { t } = useTranslation()
    const DefaultFormat = Preferences((state) => state.DefaultFormat)
    const StaticPlaceholders = Preferences((state) => state.StaticPlaceholders)
    const url = VideoData((state) => state.url)
    const channel = VideoData((state) => state.channel)
    const videoInfoStatus = VideoData((state) => state.videoInfoStatus)
    const videoInfoError = VideoData((state) => state.videoInfoError)
    const [type, setType] = useState<FileType>(DefaultFormat)
    const IsDev = IsDevelopment()

    if (!channel)
        FetchVideoInfo()
    
    useEffect(() => setType(DefaultFormat), [DefaultFormat])

    useEffect(() => {
        IsDev &&
            VideoData.setState((prev) => ({
                ...prev,
                pyodide_loaded: true,
                Qualities: prev.Qualities.length > 0 ? prev.Qualities : MOCK_QUALITIES,
            }))
        
    }, [IsDev])

    const isLoading = !url || videoInfoStatus === "idle" || videoInfoStatus === "loading"

    if (isLoading && !StaticPlaceholders)
        return <div className="splash_screen">
            <div className="loading-text">
                <Loader2 className="loader" />
                <p>{t("main.loadingContent")}</p>
            </div>

            <p className="loading-sub">{t("main.loadingSub")}</p>
        </div>

    if (videoInfoStatus === "error") 
        return <div className="splash_screen">
            <p className="title"><XCircle /> {t("main.videoFetchError")}</p>
            <p className="content">{videoInfoError || t("main.videoFetchFallback")}</p>
        </div>
    

    return (
        <div className="main">
            <DownloadSidebar type={type} setType={setType} />
            <RightPanel />
        </div>
    )
}