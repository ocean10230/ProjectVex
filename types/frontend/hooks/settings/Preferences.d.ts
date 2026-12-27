declare type DefaultFormatType = "video" | "audio"
declare type DefaultQualityType = "Best" | "Lightest"
declare type FFmpegLoadingMode = "on_demand" | "on_load" | "on_download"
declare type LanguageCode = "en" | "es" | "vn" | "fr" | "de" | "pt" | "ja" | "ko" | "zh"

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
    FFmpegLoadMode: FFmpegLoadingMode
    Language: LanguageCode
    DisableUncommonFiltering: boolean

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
    SetFFmpegLoadMode: (FFmpegLoadMode: FFmpegLoadingMode) => void
    SetLanguage: (Language: LanguageCode) => void
    SetDisableUncommonFiltering: (DisableUncommonFiltering: boolean) => void
    ResetSettings: () => void
}