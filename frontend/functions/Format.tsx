import i18n from "frontend/i18n"

export const FormatBytes = (bytes: number): string => {
    if (!bytes) return "N/A"

    const kb = bytes / 1024
    if (kb < 1024) return `${Math.round(kb)}MB`
    
    const mb = bytes / (1024 * 1024)
    if (mb < 1024) return `${Math.round(mb)}MB`
    
    const gb = mb / 1024
    return `${gb.toFixed(1)}GB`
}

export const FormatDuration = (iso?: string): string => {
    if (!iso) return "0:00"

    const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/)
    if (!match) return "0:00"

    const hours = Number(match[1] || 0)
    const minutes = Number(match[2] || 0)
    const seconds = Number(match[3] || 0)

    const pad = (n: number) => String(n).padStart(2, "0")

    return hours > 0
        ? `${hours}:${pad(minutes)}:${pad(seconds)}`
        : `${minutes}:${pad(seconds)}`
}

export const TimeAgo = (timestamp: number | string): string => {
    const ms = typeof timestamp === "number" ? timestamp : Date.parse(timestamp)
    if (isNaN(ms)) return String(timestamp)

    const diff = Math.max(0, Math.floor((Date.now() - ms) / 1000))
    if (diff < 60) return i18n.t("format.justNow")

    const mins = Math.floor(diff / 60)
    if (mins < 60) return i18n.t("format.minsAgo", { count: mins })

    const hours = Math.floor(mins / 60)
    if (hours < 24) return i18n.t("format.hoursAgo", { count: hours })

    const days = Math.floor(hours / 24)
    if (days < 7) return i18n.t("format.daysAgo", { count: days })

    return new Date(ms).toLocaleDateString(i18n.language || undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
    })
}
