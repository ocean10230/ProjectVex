import { IsDevelopment } from "hooks/utilities/Development"

export interface SystemMemoryInfo {
    totalBytes: number
    availableBytes: number
    source: "chrome.system.memory" | "deviceMemory" | "fallback"
}

const GB = 1024 ** 3

export const GetAvailableMemory = async (): Promise<SystemMemoryInfo> => {
    if (IsDevelopment()) {
        const deviceMemGiB = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4
        const totalBytes = deviceMemGiB * GB
        
        return {
            totalBytes,
            availableBytes: Math.floor(totalBytes * 0.5),
            source: "deviceMemory",
        }
    }

    try {
        const chromeAny = (globalThis as any).chrome

        if (!chrome.system) {
            const info: { capacity: number; availableCapacity: number } =
                await new Promise((resolve) => chromeAny.system.memory.getInfo(resolve))

            return {
                totalBytes: info.capacity,
                availableBytes: info.availableCapacity,
                source: "chrome.system.memory",
            }
        }

        const info = await chrome.system.memory.getInfo()

        return {
            totalBytes: info.capacity,
            availableBytes: info.availableCapacity,
            source: "chrome.system.memory",
        }
    } catch (err) {
        console.warn("[Memory] Failed to read chrome.system.memory, falling back to deviceMemory:", err)
    }

    const deviceMemGiB = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4
    const totalBytes = deviceMemGiB * GB
    
    return {
        totalBytes,
        availableBytes: Math.floor(totalBytes * 0.5),
        source: "fallback",
    }
}