import axios from "xior"
import i18n from "frontend/i18n"
import PreferenceContext from "hooks/preferences/Youtube"
import { openApiKeyModal } from "functions/Video"

let lastValidKey: LastVerifiedKey = null
let inFlight: VerificationFlightStatus = null

export default async function ValidateApiKey(customKey?: string, force = false): Promise<boolean> {
    const apiKey = (customKey ?? PreferenceContext.getState().YoutubeApiKey).trim()
    if (!apiKey) return false

    if (!force && lastValidKey === apiKey) return true
    if (inFlight && inFlight.key === apiKey) return inFlight.promise

    const videoUrl = new URL("https://www.googleapis.com/youtube/v3/videos")
    videoUrl.searchParams.set("id", "MzGS6WbZNVg")
    videoUrl.searchParams.set("part", "snippet")
    videoUrl.searchParams.set("key", apiKey)

    const promise = (async () => {
        try {
            const res = await axios.get(videoUrl.toString(), {
                validateStatus: () => true,
            })

            if (res.status !== 200) {
                lastValidKey = null
                const reason = res.data?.error?.message || i18n.t("validation.invalidApiKey")
                openApiKeyModal(reason)
                return false
            }

            lastValidKey = apiKey
            return true
        } catch {
            lastValidKey = null
            openApiKeyModal(i18n.t("validation.cannotReachApi"))
            return false
        } finally {
            if (inFlight?.key === apiKey) inFlight = null
        }
    })()

    inFlight = { key: apiKey, promise }
    return promise
}