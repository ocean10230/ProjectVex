import { extensionStorage } from "functions/Storage"
import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"

const defaultValues = {
    YoutubeApiKey: "",
    Confirmation: true,
    CloseOnCompletion: false,
    StaticPlaceholders: true,
    SendAnonymizedAnalytics: false,
    AutomaticErrorReport: false,
    AutoCheckUpdates: true,
    DefaultFormat: "video" as DefaultFormatType,
    DefaultQuality: "Best" as DefaultQualityType,
    UseCustomFileNameTemplate: false,
    FileNameTemplate: "{title}",
    SaveHistory: true,
    UseNativeFS: false,
    AllowHighResWithNativeFS: false,
    AllowLargeFilesWithNativeFS: false,
    FFmpegLoadMode: "on_demand" as FFmpegLoadingMode,
    Language: "en" as LanguageCode,
    DisableUncommonFiltering: false,
}

export const PreferenceContext = create<PreferenceState>()(
    persist(
        (set) => ({
            ...defaultValues,
            SetYoutubeApiKey: (YoutubeApiKey) => set({ YoutubeApiKey }),
            SetConfirmation: (Confirmation) => set({ Confirmation }),
            SetCloseOnCompletion: (CloseOnCompletion) => set({ CloseOnCompletion }),
            SetStaticPlaceholders: (StaticPlaceholders) => set({ StaticPlaceholders }),
            SetSendAnonymizedAnalytics: (SendAnonymizedAnalytics) => set({ SendAnonymizedAnalytics }),
            SetAutomaticErrorReport: (AutomaticErrorReport) => set({ AutomaticErrorReport }),
            SetAutoCheckUpdates: (AutoCheckUpdates) => set({ AutoCheckUpdates }),
            SetDefaultFormat: (DefaultFormat) => set({ DefaultFormat }),
            SetDefaultQuality: (DefaultQuality) => set({ DefaultQuality }),
            SetUseCustomFileNameTemplate: (UseCustomFileNameTemplate) => set({ UseCustomFileNameTemplate }),
            SetFileNameTemplate: (FileNameTemplate) => set({ FileNameTemplate }),
            SetSaveHistory: (SaveHistory) => set({ SaveHistory }),
            SetUseNativeFS: (UseNativeFS) => set({ UseNativeFS }),
            SetAllowHighResWithNativeFS: (AllowHighResWithNativeFS) => set({ AllowHighResWithNativeFS }),
            SetAllowLargeFilesWithNativeFS: (AllowLargeFilesWithNativeFS) => set({ AllowLargeFilesWithNativeFS }),
            SetFFmpegLoadMode: (FFmpegLoadMode) => set({ FFmpegLoadMode }),
            SetLanguage: (Language) => set({ Language }),
            SetDisableUncommonFiltering: (DisableUncommonFiltering) => set({ DisableUncommonFiltering }),
            ResetSettings: () => set(defaultValues),
        }),
        {
            name: "vex-settings",
            storage: createJSONStorage(() => extensionStorage),
        }
    )
)

export default PreferenceContext