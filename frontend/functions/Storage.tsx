import type { StateStorage } from "zustand/middleware"

export const extensionStorage: StateStorage = {
    getItem: async (name: string): Promise<string | null> => {
        if (!chrome?.storage?.local) return localStorage.getItem(name)

        const result = await chrome.storage.local.get(name)
        const value = result[name]

        if (value == null) return null
        return typeof value === "string" ? value : JSON.stringify(value)
    },
    setItem: async (name: string, value: string): Promise<void> => {
        if (!chrome?.storage?.local) return localStorage.setItem(name, value)
        await chrome.storage.local.set({ [name]: value })
    },
    removeItem: async (name: string): Promise<void> => {
        if (!chrome?.storage?.local) return localStorage.removeItem(name)
        await chrome.storage.local.remove(name)
    },
}