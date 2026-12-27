import { General } from "src/Config"

type ChunkHolder = {
    out: string[],
    err: string[]
}

export const chunks: ChunkHolder = {
    out: [],
    err: []
}

export let log: (...args: unknown[]) => void = (...args: unknown[]) => {
    if (General.ShowLogs.FFMpeg) console.log("[FFmpeg]", ...args)
}

export const setLogHandler = (fn: (...args: unknown[]) => void) => { log = fn }

export const onLog = ({ type, message }: FFmpegLogData, joint_out?: boolean) => {
    if (type === "stdout") {
        chunks.out.push(message)
        log(message)
    } else if (type === "stderr") {
        (joint_out ? chunks.out : chunks.err).push(message)
        log(message)
    } else console.warn("unknown log type", type, message)
}

export const onProgress = General.ShowLogs.FFMpeg
    ? ({ progress, time }: FFmpegProgressData) => log(progress, time)
    : undefined