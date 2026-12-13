declare interface FFmpegCoreModule {
    FS: any
    WORKERFS: any
    exec: (...args: string[]) => number
    ffprobe: (...args: string[]) => number
    setLogger: (cb: (data: { type: string; message: string }) => void) => void
    setProgress: (cb: (data: { progress: number; time: number }) => void) => void
    reset: () => void
}

declare type CreateFFmpegCore = (opts: {
    mainScriptUrlOrBlob: string
    locateFile: (path: string, prefix: string) => string
}) => Promise<FFmpegCoreModule>