import { useState } from "preact/hooks"
import { useTranslation } from "react-i18next"
import { ModalContext } from "hooks/utilities/Modal"
import PreferenceContext from "hooks/preferences/Youtube"
import axios from "xior"

export function ApiKeyPromptBody({ errorMessage }: ApiKeyPromptBodyProps) {
    const { t } = useTranslation()
    const [keyInput, setKeyInput] = useState(() => PreferenceContext.getState().YoutubeApiKey)
    const [customMsg, setMsg] = useState("")
    const [validating, setValidating] = useState(false)

    const handleSave = async (e: Event) => {
        e.preventDefault()
        const trimmed = keyInput.trim()
        if (!trimmed || validating) return

        setValidating(true)
        setMsg("")

        const videoUrl = new URL("https://www.googleapis.com/youtube/v3/videos")
        videoUrl.searchParams.set("id", "MzGS6WbZNVg")
        videoUrl.searchParams.set("part", "snippet")
        videoUrl.searchParams.set("key", trimmed)

        try {
            const res = await axios.get(videoUrl.toString(), {
                validateStatus: () => true
            })

            if (res.status === 200) {
                PreferenceContext.getState().SetYoutubeApiKey(trimmed)
                ModalContext.getState().SetDisplay(false)
            } else {
                const reason = res.data?.error?.message || t("modals.apiKey.invalidKey")
                setMsg(reason.replace("API key not valid.", t("modals.apiKey.invalidKey")))
            }
        } catch {
            setMsg(t("modals.apiKey.networkError"))
        } finally {
            setValidating(false)
        }
    }

    const activeError = customMsg || errorMessage?.replace("API key not valid.", t("modals.apiKey.invalidKey"))

    return (
        <form id="vex-api-key-form" onSubmit={handleSave} className="flex flex-col gap-2 py-1">
            <p className="text-xs text-muted leading-3.5">
                {t("modals.apiKey.description")}
            </p>

            {activeError && (
                <p className="text-xs text-red-400 leading-3.5">{activeError}</p>
            )}

            <input
                disabled={validating}
                value={keyInput}
                onInput={(e) => setKeyInput((e.target as HTMLInputElement).value)}
                placeholder="AIzaSy..."
                className="input password w-full"
            />
        </form>
    )
}