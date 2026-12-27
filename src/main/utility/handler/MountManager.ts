import { Config } from "core/core/FFmpeg"

import { GetPyodide } from "core/helper/Pyodide"
import { log } from "core/helper/debug/FFMpeg"

import { NativeFS } from "core/utility/handler/NativeFS"
import { BridgeBase } from "core/utility/handler/memfsBridge"
import { fetchAsBlob } from "core/utility/Blobs"

import { General } from "src/Config"

const outPrefix = `${General.OutputFolder}/`

export const mountTasks = new Map<string, Promise<FFmpegMountTask>>()
export let tempCount = 0

export const mountRemoteInput = (url: string): string => {
    const mountName = `temp${tempCount++}`
    mountTasks.set(
        mountName,
        fetchAsBlob(url).then((blob) => ({ name: mountName, data: blob }))
    )
    return `/input/${mountName}`
}

export const mountLocalInput = (cleanPath: string, unlinkFromPyodide: boolean): string => {
    const basename = cleanPath.slice(cleanPath.lastIndexOf("/") + 1)
    const pyodide = GetPyodide()

    if (!mountTasks.has(basename)) {
        const stored = cleanPath.startsWith(outPrefix) ? BridgeBase.Files.Blobs.get(basename) : undefined

        if (stored) {
            log(`mounting stored output ${basename} into FFmpeg /input/${basename}`)
            mountTasks.set(basename, Promise.resolve({ name: basename, data: stored }))
        } else if (Config.UseNativeFS && cleanPath.startsWith(outPrefix)) {
            mountTasks.set(
                basename,
                NativeFS<File>("getFile", { name: basename }).then((file) => ({
                    name: basename,
                    data: file,
                }))
            )
        } else {
            log(`mounting ${cleanPath} from Pyodide into FFmpeg /input/${basename}`)

            mountTasks.set(
                basename,
                pyodide.then((py) => {
                    const node = py.FS.lookupPath(cleanPath).node
                    const size: number = node.contents.length
                    const blob = new Blob([node.contents.subarray(0, size) as BlobPart])

                    if (unlinkFromPyodide && !Config.DisableUnlink) py.FS.unlink(cleanPath)

                    return { name: basename, data: blob }
                })
            )
        }
    }

    return `/input/${basename}`
}