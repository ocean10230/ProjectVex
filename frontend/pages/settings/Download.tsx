import { useTranslation } from "react-i18next"
import Switch from "components/ui/elements/Switch"
import CustomDropdown from "components/ui/elements/Dropdown"
import OptionDescription from "components/ui/pages/settings/SettingsDescription"
import PreferenceContext from "hooks/preferences/Youtube"
import SettingHeader from "frontend/components/SettingHeader"
import { FileWarning } from "lucide-react"
import { useEffect, useState } from "preact/hooks"
import { GetAvailableMemory } from "frontend/functions/System"

const FFMPEG_MODES: FFmpegLoadingMode[] = ["on_demand", "on_load", "on_download"]

export function DownloadSetting() {
    const { t } = useTranslation()
    const Settings = PreferenceContext()
    const [memory, setMemCapacity] = useState(-1)

    const getModeLabel = (mode: FFmpegLoadingMode) =>
        t(`settings.download.bridgeLoadWhen.modes.${mode}`)

    useEffect(() => {
        (async() => {
            const sys = await GetAvailableMemory()
            setMemCapacity(sys.availableBytes / 1024 / 1024 / 1024)
        })()
    }, [])


    return (
        <div className="wrapper">
            <SettingHeader
                Title={t("settings.download.title")}
                Description={t("settings.download.description")}
            />

            <div className="options list">
                <div className="option">
                    <OptionDescription
                        Title={t("settings.download.fileNameTemplate.title")}
                        Description={t("settings.download.fileNameTemplate.description")}
                    />

                    <div>
                        <Switch
                            Checked={Settings.UseCustomFileNameTemplate}
                            OnChecked={(v) => Settings.SetUseCustomFileNameTemplate(v)}
                        />
                    </div>
                </div>

                <div className="w-full flex flex-col gap-1 text-sm font-medium">
                    <input
                        type="text"
                        disabled={!Settings.UseCustomFileNameTemplate}
                        value={Settings.FileNameTemplate}
                        onInput={(e) => Settings.SetFileNameTemplate((e.target as HTMLInputElement).value)}
                        placeholder="{title} - {creator} [{id}]"
                        className="transition-opacity duration-200 input"
                    />
                    
                    <p className="text-xs font-normal text-muted">
                        {t("settings.download.fileNameTemplate.variables")}
                    </p>
                </div>

                <div className="option">
                    <OptionDescription
                        Title={t("settings.download.saveHistory.title")}
                        Description={t("settings.download.saveHistory.description")}
                    />

                    <div>
                        <Switch
                            Checked={Settings.SaveHistory}
                            OnChecked={(v) => Settings.SetSaveHistory(v)}
                        />
                    </div>
                </div>

                <div className="option">
                    <OptionDescription
                        Title={t("settings.download.bridgeLoadWhen.title")}
                        Description={t("settings.download.bridgeLoadWhen.description")}
                    />

                    <CustomDropdown
                        value={getModeLabel(Settings.FFmpegLoadMode ?? "on_demand")}
                        className="w-full"
                        options={FFMPEG_MODES.map(getModeLabel)}
                        onChange={(label) => {
                            const matched = FFMPEG_MODES.find((m) => getModeLabel(m) === label)
                            Settings.SetFFmpegLoadMode(matched ?? "on_demand")
                        }}
                    />
                </div>

                <div className="option">
                    <OptionDescription
                        Title={t("settings.download.useNativeFS.title")}
                        Description={t("settings.download.useNativeFS.description")}
                    />

                    <div>
                        <Switch
                            Checked={Settings.UseNativeFS}
                            OnChecked={(v) => Settings.SetUseNativeFS(v)}
                        />
                    </div>
                </div>

                {
                    memory !== 1 && memory < 8 && <div className='option flex-col text-xs text-amber-200 bg-amber-300/20 border-amber-300/30 border p-2 rounded-md'>
                        <span className="flex gap-1">
                            <FileWarning className="size-4 shrink-0" />
                            {t("settings.download.useNativeFS.caution")}
                        </span>
                    </div>
                }

                <div className={`option ${!Settings.UseNativeFS ? "opacity-40 pointer-events-none" : ""}`}>
                    <OptionDescription
                        Title={t("settings.download.allowHighRes.title")}
                        Description={t("settings.download.allowHighRes.description")}
                    />

                    <div>
                        <Switch
                            Checked={Settings.AllowHighResWithNativeFS}
                            OnChecked={(v) => Settings.SetAllowHighResWithNativeFS(v)}
                        />
                    </div>
                </div>

                <div className={`option ${!Settings.UseNativeFS ? "opacity-40 pointer-events-none" : ""}`}>
                    <OptionDescription
                        Title={t("settings.download.allowLargeFiles.title")}
                        Description={t("settings.download.allowLargeFiles.description")}
                    />

                    <div>
                        <Switch
                            Checked={Settings.AllowLargeFilesWithNativeFS}
                            OnChecked={(v) => Settings.SetAllowLargeFilesWithNativeFS(v)}
                        />
                    </div>
                </div>
            </div>
        </div>
    )
}