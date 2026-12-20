const now = Date.now()

export const MOCK_CONSOLE_LOGS: ConsoleLogEntry[] = [
    { text: "download.logs.initializingWorker", time: now - 14000 },
    { text: "download.logs.ytdlpReady", params: { version: "2026.03.17" }, time: now - 12200 },
    { text: "download.logs.extractingMetadata", params: { id: "2c12kPi-v10" }, time: now - 10500 },
    { text: "download.logs.selectedFormat", params: { format: "137 (1080p mp4) + 140 (128kbps m4a)" }, time: now - 8800 },
    { text: "download.logs.downloadingFile", params: { file: "video_1080p.mp4", folder: "Downloads" }, time: now - 7100 },
    { text: "download.logs.downloadingFile", params: { file: "audio_128kbps.m4a", folder: "Downloads" }, time: now - 4900 },
    { text: "download.logs.ffmpegMerging", params: { target: "output.mp4" }, time: now - 3100 },
    { text: "download.logs.postProcessingAudio", time: now - 1800 },
    { text: "download.downloadedToSystem", time: now - 500 },
]

export const MOCK_CONSOLE_STATE: Pick<
    ConsoleInterface,
    "logs" | "Processing" | "Progress" | "Status" | "Speed" | "Size"
> = {
    logs: MOCK_CONSOLE_LOGS,
    Processing: "download.downloadingVideo",
    Progress: 68,
    Status: 1,
    Speed: "4.8 MB/s",
    Size: "42.5 MB",
}
