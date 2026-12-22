import { General, Messages, UIConfig } from 'src/Config'

import { Sandbox } from "core/sandbox/Evaluate"
import { Fetch } from "src/proxy/HttpProxy"
import { Debugger } from "core/helper/Debug"

import { getByteSize } from "src/functions/Bytes"
import { cleanYouTubeUrl, isYoutube } from "src/functions/YouTube"

import axios from "xior"

const { Inset, Width, Height } = UIConfig

const SCALE_FACTORS: Record<ScaleType, number> = {
    small: 0.85,
    normal: 1,
    large: 1.15,
}

const getTargetCoords = (pos: Position, scale: ScaleType = "normal"): TargetCoords => {
    const factor = SCALE_FACTORS[scale] ?? 1
    const scaledWidth = Math.round(Width * factor)
    const scaledHeight = Math.round(Height * factor)

    const vw = document.documentElement.clientWidth
    const vh = document.documentElement.clientHeight

    const leftX = Inset
    const centerX = Math.max(Inset, (vw - scaledWidth) / 2)
    const rightX = Math.max(Inset, vw - scaledWidth - Inset)

    const topY = Inset
    const centerY = Math.max(Inset, (vh - scaledHeight) / 2)
    const bottomY = Math.max(Inset, vh - scaledHeight - Inset)

    const map: Record<Position, { x: number; y: number }> = {
        tl: { x: leftX, y: topY },
        t:  { x: centerX, y: topY },
        tr: { x: rightX, y: topY },
        l:  { x: leftX, y: centerY },
        c:  { x: centerX, y: centerY },
        r:  { x: rightX, y: centerY },
        bl: { x: leftX, y: bottomY },
        b:  { x: centerX, y: bottomY },
        br: { x: rightX, y: bottomY },
    }

    return map[pos] ?? map.tr
}

const tweenContainerPosition = (el: HTMLElement, pos: Position, scale: ScaleType = "normal", instant = false) => {
    const { x, y } = getTargetCoords(pos, scale)

    if (instant) {
        const prevTransition = el.style.transition
        el.style.transition = "none"
        el.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`
        void el.offsetHeight
        el.style.transition = prevTransition
        return
    }

    el.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`
}

const start = async () => {
    if (!globalThis.document) return
    if (document.getElementById("YT-DLP_Container")) return
    if (!isYoutube(location.hostname)) return alert("This extension is specialized to download videos from Youtube, other platforms that are not focused won't be able to be downloaded")
   
    try {
        await axios.get("https://aisenseapi.com/services/v1/ping")
    }
    catch {
        return alert("Your connection might be unstable, please try again later")
    }
    
    console.clear()

    const container = document.createElement("div")
    const iframe = document.createElement("iframe")

    let currentPosition: Position = "tr"
    let currentScale: ScaleType = "normal"

    container.id = "YT-DLP_Container"
    Object.assign(container.style, {
        position: "fixed",
        top: "0px",
        left: "0px",
        width: `${Width}px`,
        height: `${Height}px`,
        zIndex: "99999",
        willChange: "transform",
        transition: "transform 0.5s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.5s cubic-bezier(0.22, 1, 0.36, 1)",
    })

    tweenContainerPosition(container, currentPosition, currentScale, true)

    Object.assign(iframe.style, {
        width: "100%",
        height: "100%",
        border: "none",
    })

    const onResize = () => tweenContainerPosition(container, currentPosition, currentScale, true)
    window.addEventListener("resize", onResize)

    let dirHandle: FileSystemDirectoryHandle | undefined
    const openStreams = new Map<string, FileSystemWritableFileStream>()

    const closeStream = async (name: string) => {
        const s = openStreams.get(name)
        if (s) {
            openStreams.delete(name)
            await s.close()
        }
    }

    const FSdebugger = new Debugger("NativeFS")

    const nativeFSOp = async (m: NativeFSOpHandlerData): Promise<any> => {
        const dir = dirHandle
        const shouldLog = General.ShowLogs.FilesystemBridge
        if (!dir) {
            if (shouldLog) FSdebugger.Log("Aborted op:", m.op, "- No directory selected")
            throw new Error("No directory selected")
        }

        switch (m.op) {
            case "write": {
                let s = openStreams.get(m.name)

                if (!s) {
                    if (shouldLog)
                        FSdebugger.Log(
                            `Writing`, getByteSize(m.data), 'into', m.name, `(keepExistingData: ${!m.truncate})`
                        )

                    const fh = await dir.getFileHandle(m.name, { create: true })
                    s = await fh.createWritable({ keepExistingData: !m.truncate })
                    openStreams.set(m.name, s)
                }

                await s.write({ type: "write", position: m.offset, data: m.data })
                return
            }
            case "close":
                if (shouldLog) FSdebugger.Log(`Closing stream:`, m.name)
                return closeStream(m.name)
            case "unlink":
                if (shouldLog) FSdebugger.Log(`Unlinking file:`, m.name)
                await closeStream(m.name)
                await dir.removeEntry(m.name).catch(() => {})
                return
            case "size":
                try {
                    const size = (await (await dir.getFileHandle(m.name)).getFile()).size
                    if (shouldLog) FSdebugger.Log(`Size of ${m.name}: ${size} bytes`)
                    return size
                } catch {
                    if (shouldLog) FSdebugger.Log(`Size check failed (missing): ${m.name}`)
                    return -1
                }
            case "stat":
                try {
                    const f = await (await dir.getFileHandle(m.name)).getFile()
                    if (shouldLog)
                        FSdebugger.Log(`Stat ${m.name}: size=${f.size}, mtime=${f.lastModified / 1000}`)
                    
                    return [f.size, f.lastModified / 1000]
                } catch {
                    if (shouldLog) FSdebugger.Log(`Stat failed (missing): ${m.name}`)
                    return null
                }
            case "getFile": {
                if (shouldLog) FSdebugger.Log(`Reading File snapshot: ${m.name}`)
                const file = await (await dir.getFileHandle(m.name)).getFile()
                return file
            }
            case "writeFile": {
                const byteLen = (m.data as Uint8Array | ArrayBuffer)?.byteLength ?? "unknown"
                if (shouldLog) FSdebugger.Log(`Writing full file: ${m.name} (${byteLen} bytes)`)
                const w = await (await dir.getFileHandle(m.name, { create: true })).createWritable()
                await w.write(m.data as NativeFSData & WriteParams)
                await w.close()
                return
            }
            case "rename": {
                if (shouldLog) FSdebugger.Log(`Renaming: ${m.oldName} -> ${m.newName}`)
                await closeStream(m.oldName)
                const file = await (await dir.getFileHandle(m.oldName)).getFile()
                const w = await (await dir.getFileHandle(m.newName, { create: true })).createWritable()
                await w.write(file)
                await w.close()
                await dir.removeEntry(m.oldName)
                return
            }
            case "list": {
                const names: string[] = []
                for await (const [n, h] of (dir as any).entries())
                    if (h.kind === "file") names.push(n)
                
                if (shouldLog) FSdebugger.Log(`Listed directory (${names.length} files):`, names)
                return names
            }
            default:
                if (shouldLog) FSdebugger.Log("Unknown NativeFS op:", m.op)
                throw new Error("Unknown NativeFS op: " + m.op)
        }
    }

    iframe.onload = () => {
        const iframe_channel = new MessageChannel()
        const proxy = new MessageChannel()
        let pendingNativeFS: Promise<void> | null = null

        const iframe_port = iframe_channel.port1
        iframe_port.onmessageerror = (e) => console.error("[Vex] messageerror", e)

        iframe.contentWindow?.postMessage("content_init", "*", [iframe_channel.port2, proxy.port2])
        proxy.port1.onmessage = (e) => Fetch(e.data.request).then(result => iframe_port.postMessage({ type: Messages.ProxyResult, response: result }, [result.body]))

        iframe_port.onmessage = (e) => {
            const message = e.data

            if (General.ShowLogs.Messages)
                console.log("IFrame->Worker", message)

            switch (message.type) {
                case Messages.Sandbox:
                    if (General.ShowLogs.Messages) console.log("[Sandbox] Sandboxing some codes")

                    Sandbox(message.code).then((res) => iframe_port.postMessage({
                        type: Messages.SandboxResult,
                        result: res,
                    }))

                    break
                case Messages.DownloadVideo:
                    if (pendingNativeFS) {
                        pendingNativeFS.then(() => iframe_port.postMessage(message))
                    } else {
                        iframe_port.postMessage(message)
                    }
                    break
                case Messages.RuntimeInitialization:
                case Messages.PushVideoQuality:
                case Messages.PushAudioQuality:
                case Messages.Console:
                case Messages.VideoDownloaded:
                case Messages.StopDownload:
                case Messages.PreloadFFmpeg:
                    iframe_port.postMessage(message)
                    break
                case Messages.NativeFSSetting:
                    if (message.requestPicker) {
                        pendingNativeFS = (async () => {
                            dirHandle = undefined
                            try {
                                if ("showDirectoryPicker" in window)
                                    dirHandle = await (window as unknown as DirectoryPickerWindow).showDirectoryPicker({ mode: "readwrite" })
                                else if (navigator.storage?.getDirectory)
                                    dirHandle = await navigator.storage.getDirectory()
                                
                            } catch {
                                dirHandle = undefined
                            }
                            iframe_port.postMessage({
                                type: Messages.NativeFSSetting,
                                useNativeFS: Boolean(dirHandle)
                            })
                        })()
                    } else {
                        iframe_port.postMessage(message)
                    }
                    break
                case Messages.NativeFSRequest:
                    nativeFSOp(message)
                        .then(result => iframe_port.postMessage({ type: Messages.NativeFSResponse, id: message.id, result }))
                        .catch(e => iframe_port.postMessage({ type: Messages.NativeFSResponse, id: message.id, error: String(e) }))
                    break
                case Messages.IframePosition: {
                    const nextPos = (message.Position ?? message.position) as Position
                    if (nextPos) {
                        currentPosition = nextPos
                        tweenContainerPosition(container, currentPosition, currentScale)
                    }
                    break
                }
                case Messages.IframeScale: {
                    const nextScale = (message.Scale ?? message.scale) as ScaleType
                    if (nextScale && SCALE_FACTORS[nextScale]) {
                        currentScale = nextScale
                        const factor = SCALE_FACTORS[currentScale]
                        container.style.width = `${Math.round(Width * factor)}px`
                        container.style.height = `${Math.round(Height * factor)}px`
                        tweenContainerPosition(container, currentPosition, currentScale)
                    }
                    break
                }
                case Messages.ClosePopup:
                    window.removeEventListener("resize", onResize)
                    container.style.opacity = "0"

                    setTimeout(() => {
                        iframe.remove()
                        container.remove()
                    }, 750)

                    break
            }
        }

        iframe_port.postMessage({ type: Messages.VideoURL, dlurl: cleanYouTubeUrl(location.href) })
    }

    iframe.src = chrome.runtime.getURL("/iframe.html")
    container.appendChild(iframe)
    document.body.appendChild(container)
}

;(globalThis as unknown as { __vexStart?: () => Promise<void> }).__vexStart = start
start()