import { useTranslation } from "react-i18next"
import Switch from "components/ui/elements/Switch"
import CustomDropdown from "components/ui/elements/Dropdown"
import PreferenceContext from "hooks/preferences/Youtube"
import OptionDescription from "components/ui/pages/settings/SettingsDescription"
import SettingHeader from "frontend/components/SettingHeader"
import { SUPPORTED_LANGUAGES } from "src/i18n"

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
                <div className="option top-dropdown">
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

                <div className="option stacked">
                    <div className="descriptor">
                        <p>{t("settings.preference.apiKey.title")} <span className="required-mark">*</span></p>
                        <p className="desc">
                            {t("settings.preference.apiKey.description")}{" "}
                            <span className="desc-detail">{t("settings.preference.apiKey.descriptionDetail")}</span>
                        </p>
                    </div>

                    <input
                        value={Settings.YoutubeApiKey}
                        onInput={(e) => Settings.SetYoutubeApiKey((e.target as HTMLInputElement).value)}
                        placeholder={t("settings.preference.apiKey.placeholder")}
                        className="password input full"
                    />
                </div>

                <div className="option">
                    <div className="descriptor-wide">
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
                    <div className="descriptor">
                        <p>{t("settings.preference.staticPlaceholders.title")}</p>
                        <p className="desc narrow">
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