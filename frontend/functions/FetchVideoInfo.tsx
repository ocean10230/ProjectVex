import { useEffect, useState } from "preact/hooks"
import axios from "xior"
import PreferenceContext from "hooks/preferences/Youtube"
import { VideoCoordinator } from "frontend/manager/utilities/VideoData"

const MockedData = {
    "contents": {
        "twoColumnWatchNextResults": {
            "results": {
                "results": {
                    "contents": [
                        {
                            "videoPrimaryInfoRenderer": {
                                "title": {
                                    "runs": [
                                        {
                                            "text": "If You Can't Afford GTA 6 Play This."
                                        }
                                    ]
                                },
                                "viewCount": {
                                    "videoViewCountRenderer": {
                                        "viewCount": {
                                            "simpleText": "17,208 views"
                                        },
                                        "shortViewCount": {
                                            "simpleText": "17K views"
                                        },
                                        "originalViewCount": "17208"
                                    }
                                },
                                "trackingParams": "CK8DEMyrARgAIhMIz_7ppdezmAMVMQGDAx2r-R8M",
                                "superTitleLink": {
                                    "runs": [
                                        {
                                            "text": "#gta6"
                                        },
                                        {
                                            "text": " "
                                        },
                                        {
                                            "text": "#roblox"
                                        }
                                    ]
                                },
                                "dateText": {
                                    "simpleText": "Nov 29, 2026"
                                },
                                "relativeDateText": {
                                    "accessibility": {
                                        "accessibilityData": {
                                            "label": "3 days ago"
                                        }
                                    },
                                    "simpleText": "3d ago"
                                }
                            }
                        },
                        {
                            "videoSecondaryInfoRenderer": {
                                "owner": {
                                    "videoOwnerRenderer": {
                                        "thumbnail": {
                                            "thumbnails": [
                                                {
                                                    "url": "https://yt3.ggpht.com/7V_8HJu9CazU2DSAPjTmo3FgqzmyYNR17_PBHRB16z00WDKiiqlKqz2uS4rbj1qhEO_Uyda-=s48-c-k-c0x00ffffff-no-rj",
                                                    "width": 48,
                                                    "height": 48
                                                },
                                                {
                                                    "url": "https://yt3.ggpht.com/7V_8HJu9CazU2DSAPjTmo3FgqzmyYNR17_PBHRB16z00WDKiiqlKqz2uS4rbj1qhEO_Uyda-=s88-c-k-c0x00ffffff-no-rj",
                                                    "width": 88,
                                                    "height": 88
                                                },
                                                {
                                                    "url": "https://yt3.ggpht.com/7V_8HJu9CazU2DSAPjTmo3FgqzmyYNR17_PBHRB16z00WDKiiqlKqz2uS4rbj1qhEO_Uyda-=s176-c-k-c0x00ffffff-no-rj",
                                                    "width": 176,
                                                    "height": 176
                                                }
                                            ]
                                        },
                                        "title": {
                                            "runs": [
                                                {
                                                    "text": "Bot911yett",
                                                    "navigationEndpoint": {
                                                        "clickTrackingParams": "CK4DEOE5IhMIz_7ppdezmAMVMQGDAx2r-R8MygEE0Cmi6Q==",
                                                        "commandMetadata": {
                                                            "webCommandMetadata": {
                                                                "url": "/@Bot911yett",
                                                                "webPageType": "WEB_PAGE_TYPE_CHANNEL",
                                                                "rootVe": 3611,
                                                                "apiUrl": "/youtubei/v1/browse"
                                                            }
                                                        },
                                                        "browseEndpoint": {
                                                            "browseId": "UCPYvH-SGy26Wa5TKGD7TUVQ",
                                                            "canonicalBaseUrl": "/@Bot911yett"
                                                        }
                                                    }
                                                }
                                            ]
                                        },
                                        "subscriptionButton": {
                                            "type": "FREE"
                                        },
                                        "navigationEndpoint": {
                                            "clickTrackingParams": "CK4DEOE5IhMIz_7ppdezmAMVMQGDAx2r-R8MygEE0Cmi6Q==",
                                            "commandMetadata": {
                                                "webCommandMetadata": {
                                                    "url": "/@Bot911yett",
                                                    "webPageType": "WEB_PAGE_TYPE_CHANNEL",
                                                    "rootVe": 3611,
                                                    "apiUrl": "/youtubei/v1/browse"
                                                }
                                            },
                                            "browseEndpoint": {
                                                "browseId": "UCPYvH-SGy26Wa5TKGD7TUVQ",
                                                "canonicalBaseUrl": "/@Bot911yett"
                                            }
                                        },
                                        "subscriberCountText": {
                                            "accessibility": {
                                                "accessibilityData": {
                                                    "label": "4.81 thousand subscribers"
                                                }
                                            },
                                            "simpleText": "4.81K subscribers"
                                        },
                                        "trackingParams": "CK4DEOE5IhMIz_7ppdezmAMVMQGDAx2r-R8M"
                                    }
                                },
                                "defaultExpanded": false,
                                "descriptionCollapsedLines": 3,
                                "attributedDescription": {
                                    "content": "Gta 6 looks so bad\n#roblox #gta6 \n\nBecome a Member:    /@bot911yett  \nDiscord Server -   / discord  "
                                }
                            }
                        }
                    ]
                }
            }
        }
    }
}

interface YouTubeListResponse<T> {
    items?: T[]
    error?: { message?: string }
}

function getVideoId(value: string) {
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

    if (response.status !== 200) {
        throw new Error(body.error?.message || `YouTube API request failed (HTTP ${response.status})`)
    }

    const item = body.items?.[0]
    if (!item) throw new Error(body.error?.message || emptyMessage)

    return item
}

export default function FetchVideoInfo() {


    /*    
    useEffect(() => {
        if (PreferenceContext.persist.hasHydrated()) {
            setHydrated(true)
            return
        }

        const unsub = PreferenceContext.persist.onFinishHydration(() => setHydrated(true))

        PreferenceContext.persist.rehydrate()
        return unsub
    }, [])
    useEffect(() => {
        if (!hydrated) return

        clearVideoData()
        clearChannel()

        if (!url) {
            setStatus("idle")
            if (General.ShowLogs.Frontend)
                console.info("[Frontend] waiting for a video URL")
            return
        }

        const videoId = getVideoId(url)
        if (!videoId) {
            setStatus("error", "The current URL is not a valid YouTube video URL.")
            if (General.ShowLogs.Frontend)
                console.error("[Frontend] invalid YouTube video URL")
            return
        }

        const trimmedKey = apiKey.trim()
        if (!trimmedKey) {
            setStatus("error", "Missing YouTube Data API v3 key.")
            return
        }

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
                    "YouTube returned no video for this URL."
                )

                if (!video.snippet?.channelId) {
                    throw new Error("YouTube returned video data without a channel ID.")
                }

                const channelUrl = new URL("https://www.googleapis.com/youtube/v3/channels")
                channelUrl.searchParams.set("part", "snippet,statistics")
                channelUrl.searchParams.set("id", video.snippet.channelId)
                channelUrl.searchParams.set("key", trimmedKey)

                const channel = await fetchFirstItem<Channel>(
                    channelUrl.toString(),
                    controller.signal,
                    "YouTube returned no channel for this video."
                )
                if (!active) return

                setVideoData(video)
                setChannel(channel)
                setStatus("success")

                if (General.ShowLogs.Frontend) console.info("[Frontend] metadata loaded", videoId)
            } catch (error) {
                if (!active) return

                if (error instanceof AxiosError && (error.response?.status === 400 || error.response?.status === 403)) {
                    const apiReason = (error.response.data as YouTubeListResponse<unknown>)?.error?.message
                        || "Invalid or restricted YouTube API key."
                    setStatus("error", apiReason)
                    openApiKeyModal(apiReason)
                    return
                }

                const message = error instanceof Error && error.name === "AbortError"
                    ? `YouTube API request timed out after ${APIConfig.REQUEST_TIMEOUT_MS / 1000} seconds.`
                    : error instanceof Error
                        ? error.message
                        : "An unknown error occurred while fetching video information."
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
    }, [url, apiKey, hydrated, clearChannel, clearVideoData, setChannel, setStatus, setVideoData])*/

    function extractJsonVariable<T = any>(html: string, varName: string): T | null {
        const marker = `var ${varName} =`
        const altMarker = `window["${varName}"] =`
        let idx = html.indexOf(marker)
        if (idx === -1) idx = html.indexOf(altMarker)
        if (idx === -1) return null

        const start = html.indexOf("{", idx)
        if (start === -1) return null

        let depth = 0
        let inString = false
        let escape = false

        for (let i = start; i < html.length; i++) {
            const ch = html[i]

            if (inString) {
                if (escape) {
                    escape = false
                } else if (ch === "\\") {
                    escape = true
                } else if (ch === '"') {
                    inString = false
                }
                continue
            }

            if (ch === '"') {
                inString = true
            } else if (ch === "{") {
                depth++
            } else if (ch === "}") {
                depth--
                if (depth === 0) {
                    try {
                        return JSON.parse(html.slice(start, i + 1)) as T
                    } catch {
                        return null
                    }
                }
            }
        }

        return null
    }

    async function scrapeYoutubeWatchPage(videoId: string) {
        const isDev = import.meta.env.MODE === "development"
        if (isDev)
            return MockedData

        const res = await axios.get(`https://www.youtube.com/watch?v=${videoId}&hl=en`)
        const html = res.data

        const initialData = extractJsonVariable(html, "ytInitialData")

        return initialData
    }

    scrapeYoutubeWatchPage("2c12kPi-v10").then((data) => {
        VideoCoordinator.setState({
            YoutubeData: data,
            Thumbnails: `https://i.ytimg.com/vi/2c12kPi-v10/hqdefault.jpg`
        })
    })
}