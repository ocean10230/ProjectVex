declare interface FFmpegLogData {
    type: string
    message: string
}

declare interface FFmpegProgressData {
    progress: number
    time: number
}

declare interface FFmpegMountTask {
    name: string
    data: Blob
}

declare interface FFmpegCoreModule {
    FS: any
    WORKERFS: any
    exec: (...args: string[]) => number
    ffprobe: (...args: string[]) => number
    setLogger: (cb: (data: FFmpegLogData) => void) => void
    setProgress: (cb: (data: FFmpegProgressData) => void) => void
    reset: () => void
}

declare type CreateFFmpegCore = (opts: {
    mainScriptUrlOrBlob: string
    locateFile: (path: string, prefix: string) => string
}) => Promise<FFmpegCoreModule>