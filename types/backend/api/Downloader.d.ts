interface Window {
    AddResolution: (Resolution: string, Extension: string, Size: number, ID: string) => void
    AddAudio: (Bitrate: number, Extension: string, Size: number, ID: string) => void

    FFMpegBridge: any
    FFmpegOutputs: typeof FFmpegOutputs
    CreateWorker: () => any
    SetIsAudio: (boolean: boolean) => any
    Sandbox: (code: string) => any
    FetchWithProxy: (data: any) => Promise<ProxyResult>

    CurrentFileBlob: Blob
}