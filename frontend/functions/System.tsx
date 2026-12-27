import { IsDevelopment } from "hooks/utilities/Development"

const GB = 1024 ** 3

export const GetAvailableMemory = async (): Promise<SystemMemoryInfo> => {
    if (IsDevelopment()) {
        const deviceMemGiB = (navigator as NavigatorWithDeviceMemory).deviceMemory ?? 4
        const totalBytes = deviceMemGiB * GB
        
        return {
            totalBytes,
            availableBytes: Math.floor(totalBytes * 0.5),
            usedBytes: totalBytes - Math.floor(totalBytes * 0.5) ,
            source: "deviceMemory",
        }
    }

    try {
        const chromeAny = (globalThis as any).chrome

        if (!chrome.system) {
            const info: ChromeMemoryInfo =
                await new Promise((resolve) => chromeAny.system.memory.getInfo(resolve))

            return {
                totalBytes: info.capacity,
                availableBytes: info.availableCapacity,
                usedBytes: info.capacity - info.availableCapacity,
                source: "chrome.system.memory",
            }
        }

        const info = await chrome.system.memory.getInfo()

        return {
            totalBytes: info.capacity,
            availableBytes: info.availableCapacity,
            usedBytes: info.capacity - info.availableCapacity,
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
        usedBytes: totalBytes - Math.floor(totalBytes * 0.5),
        source: "fallback",
    }
}