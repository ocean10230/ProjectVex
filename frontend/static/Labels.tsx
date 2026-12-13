export const PositionGrid: Position[] = [
    "tl", "t", "tr",
    "l",  "c", "r",
    "bl", "b", "br"
]

export const PositionLabels: Record<Position, string> = {
    tl: "Top Left",
    t: "Top Center",
    tr: "Top Right",
    l: "Middle Left",
    c: "Center",
    r: "Middle Right",
    bl: "Bottom Left",
    b: "Bottom Center",
    br: "Bottom Right"
}


export const FFmpegLoadLabels: Record<FFmpegLoadingMode, string> = {
    on_demand: "When needed",
    on_load: "On Startup",
    on_download: "Download start",
}

export const FFmpegLoadByLabel: Record<string, FFmpegLoadingMode> = {
    "When needed": "on_demand",
    "On Startup": "on_load",
    "Download start": "on_download",
}