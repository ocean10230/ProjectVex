declare type DefaultFormatType = "video" | "audio"
declare type DefaultQualityType = "Best" | "Lightest"

declare interface SettingsState {
    YoutubeApiKey: string
    Confirmation: boolean
    CloseOnCompletion: boolean
    StaticPlaceholders: boolean
    SendAnonymizedAnalytics: boolean
    AutomaticErrorReport: boolean
    AutoCheckUpdates: boolean

    DefaultFormat: DefaultFormatType
    DefaultQuality: DefaultQualityType
    FileNameTemplate: string
    SaveHistory: boolean
    UseNativeFS: boolean

    SetYoutubeApiKey: (YoutubeApiKey: string) => void
    SetConfirmation: (Confirmation: boolean) => void
    SetCloseOnCompletion: (CloseOnCompletion: boolean) => void
    SetStaticPlaceholders: (StaticPlaceholders: boolean) => void
    SetSendAnonymizedAnalytics: (SendAnonymizedAnalytics: boolean) => void
    SetAutomaticErrorReport: (AutomaticErrorReport: boolean) => void
    SetAutoCheckUpdates: (AutoCheckUpdates: boolean) => void
    SetDefaultFormat: (DefaultFormat: DefaultFormatType) => void
    SetDefaultQuality: (DefaultQuality: DefaultQualityType) => void
    SetFileNameTemplate: (FileNameTemplate: string) => void
    SetSaveHistory: (SaveHistory: boolean) => void
    SetUseNativeFS: (UseNativeFS: boolean) => void
    ResetSettings: () => void
}