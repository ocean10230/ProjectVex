export const MOCK_QUALITIES: Array<VideoQuality | AudioQuality> = [
    { type: "video", resolution: 1080, extension: "mp4", size: 42 * 1024 * 1024, id: "137" },
    { type: "video", resolution: 720, extension: "mp4", size: 24 * 1024 * 1024, id: "136" },
    { type: "video", resolution: 480, extension: "mp4", size: 12 * 1024 * 1024, id: "135" },
    { type: "video", resolution: 360, extension: "mp4", size: 6 * 1024 * 1024, id: "18" },
    { type: "audio", bitrate: 128, extension: "m4a", size: 4 * 1024 * 1024, id: "140" },
    { type: "audio", bitrate: 64, extension: "opus", size: 2 * 1024 * 1024, id: "250" },
]

export const THUMBNAIL_VARIANTS = [
    { id: "maxresdefault", label: "Max Res", detail: "JPG • 1280x720" },
    { id: "sddefault", label: "SD", detail: "JPG • 640x480" },
    { id: "hqdefault", label: "HQ", detail: "JPG • 480x360" },
    { id: "mqdefault", label: "MQ", detail: "JPG • 320x180" },
    { id: "default", label: "Default", detail: "JPG • 120x90" },
]