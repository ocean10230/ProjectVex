export function isYoutube(host: string): boolean {
    const isShortHost = host === "youtu.be"
    const isYouTube = isShortHost
        || host === "youtube.com"
        || host.endsWith(".youtube.com")
    return isYouTube
}

export function getYouTubeVideoId(value: string): string | undefined {
    try {
        const parsed = new URL(value)
        const host = parsed.hostname.toLowerCase()
        const isShortHost = host === "youtu.be"
        const isYouTube = isShortHost
            || host === "youtube.com"
            || host.endsWith(".youtube.com")
            || host === "youtube-nocookie.com"
            || host.endsWith(".youtube-nocookie.com")

        if (!isYouTube) return

        const id = isShortHost
            ? parsed.pathname.split("/").filter(Boolean)[0]
            : parsed.searchParams.get("v")
            ?? parsed.pathname.match(/^\/(?:shorts|embed|live|v)\/([^/?]+)/)?.[1]

        return id && /^[\w-]{11}$/.test(id) ? id : undefined
    } catch {
        return
    }
}

/** Normalizes any YouTube video URL to `https://youtube.com/watch?v=<id>`. */
export function cleanYouTubeUrl(value: string): string {
    const id = getYouTubeVideoId(value)
    return id ? `https://youtube.com/watch?v=${id}` : value
}
