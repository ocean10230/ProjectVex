declare type BaseQuality = {
    size: number
    id: string
    type: "audio" | "video"
    extension: "opus" | "m4a" | "mp4"
}

declare type AudioQuality = BaseQuality & {
    type: "audio"
    extension: "opus" | "m4a"
    bitrate: number
}

declare type VideoQuality = BaseQuality & {
    type: "video"
    extension: "mp4"
    resolution: number
}

declare module "*.py"