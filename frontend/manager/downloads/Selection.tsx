import { create } from 'zustand'

export const DownloadManager = create<DownloadSelectionState>()((set) => ({
    type: "video",
    change(type) { set({ type }) }
}))