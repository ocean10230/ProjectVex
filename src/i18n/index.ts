import i18n from "i18next"
import { initReactI18next } from "react-i18next"

import en from "./locales/en.json"
import es from "./locales/es.json"
import vn from "./locales/vi.json"
import fr from "./locales/fr.json"
import de from "./locales/de.json"
import pt from "./locales/pt.json"
import ja from "./locales/ja.json"
import ko from "./locales/ko.json"
import zh from "./locales/zh.json"

export const SUPPORTED_LANGUAGES: Array<{ code: LanguageCode; label: string }> = [
    { code: "en", label: "English" },
    { code: "es", label: "Spanish" },
    { code: "vn", label: "Vietnamese" },
    { code: "fr", label: "Français" },
    { code: "de", label: "Deutsch" },
    { code: "pt", label: "Português" },
    { code: "ja", label: "日本語" },
    { code: "ko", label: "한국어" },
    { code: "zh", label: "简体中文" }
]

void i18n
    .use(initReactI18next)
    .init({
        resources: {
            en: { translation: en },
            es: { translation: es },
            vn: { translation: vn },
            fr: { translation: fr },
            de: { translation: de },
            pt: { translation: pt },
            ja: { translation: ja },
            ko: { translation: ko },
            zh: { translation: zh },
        },
        lng: "en",
        fallbackLng: "en",
        interpolation: {
            escapeValue: false,
        },
    })

export default i18n
