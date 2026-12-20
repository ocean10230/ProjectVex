import i18n from "i18next"
import { initReactI18next } from "react-i18next"

import en from "./locales/en.json"
import es from "./locales/es.json"
import vn from "./locales/vi.json"

export const SUPPORTED_LANGUAGES: Array<{ code: LanguageCode; label: string }> = [
    { code: "en", label: "English" },
    { code: "es", label: "Spanish" },
    { code: "vn", label: "Vietnamese" }
]

void i18n
    .use(initReactI18next)
    .init({
        resources: {
            en: { translation: en },
            es: { translation: es },
            vn: { translation: vn },
        },
        lng: "en",
        fallbackLng: "en",
        interpolation: {
            escapeValue: false,
        },
    })

export default i18n
