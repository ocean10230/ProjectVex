declare interface SystemMemoryInfo {
    totalBytes: number
    availableBytes: number
    usedBytes: number
    source: "chrome.system.memory" | "deviceMemory" | "fallback"
}

declare interface ChromeMemoryInfo {
    capacity: number
    availableCapacity: number
}

declare type NavigatorWithDeviceMemory = Navigator & {
    deviceMemory?: number
}