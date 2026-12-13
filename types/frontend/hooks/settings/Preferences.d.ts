declare type DefaultFormatType = "video" | "audio"
declare type DefaultQualityType = "Best" | "Lightest"
declare type FFmpegLoadModeType = "on_demand" | "on_load" | "on_download"

declare interface PreferenceState {
    YoutubeApiKey: string
    Confirmation: boolean
    CloseOnCompletion: boolean
    StaticPlaceholders: boolean
    SendAnonymizedAnalytics: boolean
    AutomaticErrorReport: boolean
    AutoCheckUpdates: boolean

    DefaultFormat: DefaultFormatType
    DefaultQuality: DefaultQualityType
    UseCustomFileNameTemplate: boolean
    FileNameTemplate: string
    SaveHistory: boolean
    UseNativeFS: boolean
    AllowHighResWithNativeFS: boolean
    AllowLargeFilesWithNativeFS: boolean
    FFmpegLoadMode: FFmpegLoadModeType

    SetYoutubeApiKey: (YoutubeApiKey: string) => void
    SetConfirmation: (Confirmation: boolean) => void
    SetCloseOnCompletion: (CloseOnCompletion: boolean) => void
    SetStaticPlaceholders: (StaticPlaceholders: boolean) => void
    SetSendAnonymizedAnalytics: (SendAnonymizedAnalytics: boolean) => void
    SetAutomaticErrorReport: (AutomaticErrorReport: boolean) => void
    SetAutoCheckUpdates: (AutoCheckUpdates: boolean) => void
    SetDefaultFormat: (DefaultFormat: DefaultFormatType) => void
    SetDefaultQuality: (DefaultQuality: DefaultQualityType) => void
    SetUseCustomFileNameTemplate: (UseCustomFileNameTemplate: boolean) => void
    SetFileNameTemplate: (FileNameTemplate: string) => void
    SetSaveHistory: (SaveHistory: boolean) => void
    SetUseNativeFS: (UseNativeFS: boolean) => void
    SetAllowHighResWithNativeFS: (AllowHighResWithNativeFS: boolean) => void
    SetAllowLargeFilesWithNativeFS: (AllowLargeFilesWithNativeFS: boolean) => void
    SetFFmpegLoadMode: (FFmpegLoadMode: FFmpegLoadModeType) => void
    ResetSettings: () => void
}