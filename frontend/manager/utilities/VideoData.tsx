import { create } from 'zustand'

export const VideoData = create<VideoStateManager>()((set) => ({
    selection_id: "",
    setSelectionId: (id) => set(prev => ({ ...prev, selection_id: id })),

    Qualities: [],
    videoInfoStatus: "idle",
    selected_media: "bv*[vcodec^=avc1]+ba[acodec^=m4a]/bv*[ext=mp4]+ba[ext=m4a]/b[ext=mp4]/b",

    setVideoData: (data: YoutubeVideoInfo) => set({ video: data }),
    clearVideoData: () => set({ video: undefined }),

    setChannel: (data: Channel) => set({ channel: data }),
    clearChannel: () => set({ channel: undefined }),

    setQualities: (qualities) => set({ Qualities: qualities }),
    clearQualities: () => set({ Qualities: [] }),

    setVideoInfoStatus: (status, error) => set({
        videoInfoStatus: status,
        videoInfoError: error
    }),

    setDownloadedQualityID: (selected_media) => set(prev => ({ ...prev, selected_media })),

    customFormat: "",
    extraArgs: "",
    customFFmpegFlags: "",
    remuxContainer: "Original",
    setCustomFormat: (customFormat) => set({ customFormat }),
    setExtraArgs: (extraArgs) => set({ extraArgs }),
    setCustomFFmpegFlags: (customFFmpegFlags) => set({ customFFmpegFlags }),
    setRemuxContainer: (remuxContainer) => set({ remuxContainer }),

    url: undefined,
    setURL: (data: string) => set({ url: data }),
    clearURL: () => set({ url: undefined }),
}))