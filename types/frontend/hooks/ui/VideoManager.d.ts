declare type VideoInfoStatus = "idle" | "loading" | "success" | "error"

declare interface VideoStateManager {
    url?: string
    setURL: (data: string) => void
    clearURL: () => void

    video?: YoutubeVideoInfo
    channel?: Channel
    Qualities: Array<AudioQuality | VideoQuality>
    videoInfoStatus: VideoInfoStatus
    videoInfoError?: string

    setVideoData: (data: YoutubeVideoInfo) => void
    clearVideoData: () => void

    setChannel: (data: Channel) => void
    clearChannel: () => void

    setQualities: (qualities: Array<AudioQuality | VideoQuality>) => void
    clearQualities: () => void

    setVideoInfoStatus: (status: VideoInfoStatus, error?: string) => void
    setDownloadedQualityID: (selected_media: string) => void
    setSelectionId: (id: string) => void

    pyodide_loaded?: boolean
    selected_media: string
    selection_id: string

    customFormat: string
    extraArgs: string
    customFFmpegFlags: string
    remuxContainer: string
    setCustomFormat: (customFormat: string) => void
    setExtraArgs: (extraArgs: string) => void
    setCustomFFmpegFlags: (customFFmpegFlags: string) => void
    setRemuxContainer: (remuxContainer: string) => void
}
