import { useEffect, useRef, useState } from "preact/hooks"
import axios, { AxiosError } from "xior"
import i18n from "frontend/i18n"

import { General, APIConfig } from "src/Config"

import { ApiKeyPromptBody } from "components/ui/prompt/APIKeyPrompt"

import { VideoData } from "hooks/utilities/VideoData"
import { ModalContext } from "hooks/utilities/Modal"
import PreferenceContext from "hooks/preferences/Youtube"

const getVideoId = (value: string) => {
    try {
        const parsed = new URL(value)
        const host = parsed.hostname.toLowerCase()
        const isYouTube = host === "youtu.be"
            || host === "youtube.com"
            || host.endsWith(".youtube.com")

        if (!isYouTube) return

        const id = host === "youtu.be"
            ? parsed.pathname.split("/").filter(Boolean)[0]
            : parsed.searchParams.get("v")
            ?? parsed.pathname.match(/^\/(?:shorts|embed|live|v)\/([^/?]+)/)?.[1]

        return id && /^[\w-]{11}$/.test(id) ? id : undefined
    } catch {
        return
    }
}

async function fetchFirstItem<T>(url: string, signal: AbortSignal, emptyMessage: string) {
    const response = await axios.get(url, { signal })
    const body = response.data as YouTubeListResponse<T>

    if (response.status !== 200) throw new Error(body.error?.message || `YouTube API request failed (HTTP ${response.status})`)

    const item = body.items?.[0]
    if (!item) throw new Error(body.error?.message || emptyMessage)

    return item
}

export function openApiKeyModal(errorMessage?: string) {
    const modal = ModalContext.getState()
    modal.SetContent({
        Title: i18n.t("modals.apiKey.title"),
        Content: <ApiKeyPromptBody errorMessage={errorMessage} />,
        Actions: [
            <button
                key="save-api-key"
                type="submit"
                form="vex-api-key-form"
                className="accent text-xs"
            >
                {i18n.t("common.save")}
            </button>,
        ],
    })
    modal.SetDisplay(true, false)
}

export default function FetchVideo() {
    const apiKey = PreferenceContext(state => state.YoutubeApiKey)
    const [hydrated, setHydrated] = useState(() => PreferenceContext.persist.hasHydrated())
    const url = VideoData(state => state.url)

    const lastFetchedKeyRef = useRef<string | null>(null)

    useEffect(() => {
        if (PreferenceContext.persist.hasHydrated()) return setHydrated(true)
        const unsub = PreferenceContext.persist.onFinishHydration(() => setHydrated(true))
        PreferenceContext.persist.rehydrate()
        return unsub
    }, [])

    useEffect(() => {
        if (!hydrated) return

        const {
            clearVideoData,
            clearChannel,
            setVideoData,
            setChannel,
            setVideoInfoStatus: setStatus,
        } = VideoData.getState()

        if (!url) {
            lastFetchedKeyRef.current = null
            clearVideoData()
            clearChannel()
            setStatus("idle")
            if (General.ShowLogs.Frontend)
                console.info("[Frontend] waiting for a video URL")
            return
        }

        const videoId = getVideoId(url)
        if (!videoId) {
            lastFetchedKeyRef.current = null
            clearVideoData()
            clearChannel()
            setStatus("error", i18n.t("validation.invalidUrl"))
            if (General.ShowLogs.Frontend)
                console.error("[Frontend] invalid YouTube video URL")
            return
        }

        const trimmedKey = apiKey.trim()
        if (!trimmedKey) {
            lastFetchedKeyRef.current = null
            setStatus("error", i18n.t("validation.missingApiKey"))
            openApiKeyModal()
            return
        }

        const requestSignature = `${videoId}:${trimmedKey}`
        if (lastFetchedKeyRef.current === requestSignature) return

        clearVideoData()
        clearChannel()

        const controller = new AbortController()
        const timeout = window.setTimeout(() => controller.abort(), APIConfig.REQUEST_TIMEOUT_MS)
        let active = true

        setStatus("loading")

        if (General.ShowLogs.Frontend)
            console.info("[Frontend] fetching metadata", videoId)

        const videosUrl = new URL("https://www.googleapis.com/youtube/v3/videos")
        videosUrl.searchParams.set("id", videoId)
        videosUrl.searchParams.set("part", "snippet,contentDetails")
        videosUrl.searchParams.set("key", trimmedKey)

        void (async () => {
            try {
                const video = await fetchFirstItem<YoutubeVideoInfo>(
                    videosUrl.toString(),
                    controller.signal,
                    i18n.t("validation.noVideo")
                )

                if (!video.snippet?.channelId) throw new Error(i18n.t("validation.noChannelId"))

                const channelUrl = new URL("https://www.googleapis.com/youtube/v3/channels")
                channelUrl.searchParams.set("part", "snippet,statistics")
                channelUrl.searchParams.set("id", video.snippet.channelId)
                channelUrl.searchParams.set("key", trimmedKey)

                const channel = await fetchFirstItem<Channel>(
                    channelUrl.toString(),
                    controller.signal,
                    i18n.t("validation.noChannel")
                )
                if (!active) return

                lastFetchedKeyRef.current = requestSignature
                setVideoData(video)
                setChannel(channel)
                setStatus("success")

                if (General.ShowLogs.Frontend) console.info("[Frontend] metadata loaded", videoId)
            } catch (error) {
                if (!active) return
                lastFetchedKeyRef.current = null

                if (error instanceof AxiosError && (error.response?.status === 400 || error.response?.status === 403)) {
                    const apiReason = (error.response.data as YouTubeListResponse<unknown>)?.error?.message
                        || i18n.t("validation.invalidApiKey")
                    setStatus("error", apiReason)
                    openApiKeyModal(apiReason)
                    return
                }

                const message = error instanceof Error && error.name === "AbortError"
                    ? i18n.t("validation.timeout", { seconds: APIConfig.REQUEST_TIMEOUT_MS / 1000 })
                    : error instanceof Error
                        ? error.message
                        : i18n.t("validation.unknownFetchError")
                
                        setStatus("error", message)

                console.error("[Frontend] metadata request failed", message)
            } finally {
                window.clearTimeout(timeout)
            }
        })()

        return () => {
            active = false
            window.clearTimeout(timeout)
            controller.abort()
        }
    }, [url, apiKey, hydrated])
}