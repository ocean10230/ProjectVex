import { useTranslation } from "react-i18next"
import Switch from "components/ui/elements/Switch"
import CustomDropdown from "components/ui/elements/Dropdown"
import PreferenceContext from "hooks/preferences/Youtube"
import OptionDescription from "components/ui/pages/settings/SettingsDescription"
import BetaBadge from "components/layout/BetaBadge"
import SettingHeader from "frontend/components/SettingHeader"
import { SUPPORTED_LANGUAGES } from "frontend/i18n"

export function Preference() {
    const { t } = useTranslation()
    const Settings = PreferenceContext()

    const currentLanguageLabel =
        SUPPORTED_LANGUAGES.find((l) => l.code === Settings.Language)?.label ?? "English"

    return (
        <div className="wrapper">
            <SettingHeader
                Title={t("settings.preference.title")}
                Description={t("settings.preference.description")}
            />

            <div className="options list">
                <div className="z-99 option">
                    <OptionDescription
                        Title={t("settings.preference.language.title")}
                        Description={t("settings.preference.language.description")}
                    />

                    <CustomDropdown
                        value={currentLanguageLabel}
                        options={SUPPORTED_LANGUAGES.map((l) => l.label)}
                        onChange={(label) => {
                            const picked = SUPPORTED_LANGUAGES.find((l) => l.label === label)
                            if (picked) Settings.SetLanguage(picked.code)
                        }}
                    />
                </div>

                <div className="option w-full justify-between flex-col gap-2">
                    <div className="flex flex-col leading-3.5">
                        <p>{t("settings.preference.apiKey.title")} <span className="bg-clip-text primary-element text-transparent">*</span></p>
                        <p className="text-xs font-normal text-muted">
                            {t("settings.preference.apiKey.description")}{" "}
                            <span className={"compact:hidden"}>{t("settings.preference.apiKey.descriptionDetail")}</span>
                        </p>
                    </div>

                    <input
                        value={Settings.YoutubeApiKey}
                        onInput={(e) => Settings.SetYoutubeApiKey((e.target as HTMLInputElement).value)}
                        placeholder={t("settings.preference.apiKey.placeholder")}
                        className="w-full password input"
                    />
                </div>

                <div className="option">
                    <div className="w-80">
                        <OptionDescription
                            Title={t("settings.preference.confirmation.title")}
                            Description={t("settings.preference.confirmation.description")}
                        />
                    </div>
                    
                    <Switch
                        Checked={Settings.Confirmation}
                        OnChecked={(v) => Settings.SetConfirmation(v)}
                    />
                </div>

                <div className="option">
                    <OptionDescription
                        Title={t("settings.preference.closeOnCompletion.title")}
                        Description={t("settings.preference.closeOnCompletion.description")}
                    />

                    <Switch
                        Checked={Settings.CloseOnCompletion}
                        OnChecked={(v) => Settings.SetCloseOnCompletion(v)}
                    />
                </div>

                <div className="option">
                    <div className="flex flex-col leading-3.5">
                        <p>{t("settings.preference.staticPlaceholders.title")}</p>
                        <p className="text-xs font-normal text-muted w-50">
                            {t("settings.preference.staticPlaceholders.description")}
                        </p>
                    </div>
                    <Switch
                        Checked={Settings.StaticPlaceholders}
                        OnChecked={(v) => Settings.SetStaticPlaceholders(v)}
                    />
                </div>

                <div className="option">
                    <OptionDescription
                        Title={<p>{t("settings.preference.analytics.title")} <BetaBadge/> </p>}
                        Description={t("settings.preference.analytics.description")}
                    />
                
                    <Switch
                        Checked={Settings.SendAnonymizedAnalytics}
                        OnChecked={(v) => Settings.SetSendAnonymizedAnalytics(v)}
                    />
                </div>

                <div className="option">
                    <OptionDescription
                        Title={<p>{t("settings.preference.errorReport.title")} <BetaBadge/> </p>}
                        Description={t("settings.preference.errorReport.description")}
                    />

                    <Switch
                        Checked={Settings.AutomaticErrorReport}
                        OnChecked={(v) => Settings.SetAutomaticErrorReport(v)}
                    />
                </div>

                <div className="option">
                    <OptionDescription
                        Title={t("settings.preference.autoCheckUpdates.title")}
                        Description={t("settings.preference.autoCheckUpdates.description")}
                    />

                    <Switch
                        Checked={Settings.AutoCheckUpdates}
                        OnChecked={(v) => Settings.SetAutoCheckUpdates(v)}
                    />
                </div>
            </div>
        </div>
    )
}