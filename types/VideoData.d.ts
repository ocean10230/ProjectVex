declare type VideoInfoStatus = "idle" | "loading" | "success" | "error"

declare interface NewVideoStateManager {
    YoutubeData?: ytInitialData
    SetYoutubeData: (data: ytInitialData) => void

    Qualities: Array<AudioQuality | VideoQuality>
    VideoInfoStatus: VideoInfoStatus
    Thumbnails: string

    PyodideLoaded?: boolean
    SelectedFormat: {
        FormatString: FormatString
        ID: number
    }

    SetSelectedFormat: (format: { FormatString: FormatString, ID: number }) => void
    SetVideoInfoStatus: (status: VideoInfoStatus) => void
    SetThumbnails: (thumbnails: string) => void
    SetPyodideLoaded: (loaded: boolean) => void
    SetQualities: (qualities: Array<AudioQuality | VideoQuality>) => void
}