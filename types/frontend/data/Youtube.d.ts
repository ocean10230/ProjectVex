interface YouTubeListResponse<T> {
    items?: T[]
    error?: { message?: string }
}