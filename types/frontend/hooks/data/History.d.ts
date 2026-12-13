declare interface DownloadItem {
    id: string
    title: string
    quality: string
    size: string
    timestamp: number
    thumbnail: string
}

declare interface HistoryStore {
    history: DownloadItem[]
    add: (item: DownloadItem) => void
    remove: (id: string) => void
    clear: () => void
}