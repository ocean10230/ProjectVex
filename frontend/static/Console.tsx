const now = Date.now()

export const MOCK_CONSOLE_LOGS: Array<{ text: string; time: number }> = [
    { text: "[Worker] Initializing Pyodide runtime...", time: now - 14000 },
    { text: "[Worker] YT-DLP ready (2026.03.17)", time: now - 12200 },
    { text: "[Worker] Extracting metadata for 2c12kPi-v10...", time: now - 10500 },
    { text: "[Worker] Selected format: 137 (1080p mp4) + 140 (128kbps m4a)", time: now - 8800 },
    { text: "Downloading video_1080p.mp4 to Downloads", time: now - 7100 },
    { text: "Downloading audio_128kbps.m4a to Downloads", time: now - 4900 },
    { text: "[ffmpeg] Merging video and audio streams into output.mp4", time: now - 3100 },
    { text: "Post-processing audio metadata...", time: now - 1800 },
    { text: "Downloaded file to system!", time: now - 500 },
]

export const MOCK_CONSOLE_STATE: Pick<
    ConsoleInterface,
    "logs" | "Processing" | "Progress" | "Status" | "Speed" | "Size"
> = {
    logs: MOCK_CONSOLE_LOGS,
    Processing: "Downloading video...",
    Progress: 68,
    Status: 1,
    Speed: "4.8 MB/s",
    Size: "42.5 MB",
}
