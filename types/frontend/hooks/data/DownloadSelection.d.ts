interface DownloadSelectionState {
    type: FileType
    change: (type: FileType) => void
}