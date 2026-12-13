declare interface SystemMemoryInfo {
    totalBytes: number
    availableBytes: number
    source: "chrome.system.memory" | "deviceMemory" | "fallback"
}