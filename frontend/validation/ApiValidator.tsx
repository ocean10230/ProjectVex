import axios from "xior"
import PreferenceContext from "hooks/preferences/Youtube"
import { openApiKeyModal } from "functions/FetchVideoInfo"

let lastValidKey: string | null = null
let inFlight: { key: string; promise: Promise<boolean> } | null = null

export default async function ValidateApiKey(customKey?: string, force = false): Promise<boolean> {
    const apiKey = (customKey ?? PreferenceContext.getState().YoutubeApiKey).trim()
    if (!apiKey) return false

    if (!force && lastValidKey === apiKey)
        return true
    if (inFlight && inFlight.key === apiKey)
        return inFlight.promise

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
                const reason = res.data?.error?.message || "Invalid API Key"
                openApiKeyModal(reason)
                return false
            }

            lastValidKey = apiKey
            return true
        } catch {
            lastValidKey = null
            openApiKeyModal("Could not reach YouTube API to verify key")
            return false
        } finally {
            if (inFlight?.key === apiKey) {
                inFlight = null
            }
        }
    })()

    inFlight = { key: apiKey, promise }
    return promise
}