import { Sandbox } from "src/downloader/sandbox/Evaluate"
import { Fetch } from "src/proxy/HttpProxy"
import { General, Messages, UIConfig } from 'src/Config'

const { Inset, Width, Height } = UIConfig

const getTargetCoords = (pos: Position): { x: number; y: number } => {
    const vw = document.documentElement.clientWidth
    const vh = document.documentElement.clientHeight

    const leftX = Inset
    const centerX = Math.max(Inset, (vw - Width) / 2)
    const rightX = Math.max(Inset, vw - Width - Inset)

    const topY = Inset
    const centerY = Math.max(Inset, (vh - Height) / 2)
    const bottomY = Math.max(Inset, vh - Height - Inset)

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

const tweenContainerPosition = (el: HTMLElement, pos: Position, instant = false) => {
    const { x, y } = getTargetCoords(pos)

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
    if (!location.hostname.includes("youtube.com")) return alert("This extension is specialized to download videos from Youtube, other platforms that are not focused won't be able to be downloaded")
    console.clear()

    const old = document.getElementById("YT-DLP_ProjectVexContainer")
    if (old) old.remove()

    const container = document.createElement("div")
    const iframe = document.createElement("iframe")

    let currentPosition: Position = "tr"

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

    tweenContainerPosition(container, currentPosition, true)

    Object.assign(iframe.style, {
        width: "100%",
        height: "100%",
        border: "none",
    })

    const onResize = () => tweenContainerPosition(container, currentPosition, true)
    window.addEventListener("resize", onResize)

    // The directory handle must stay in this (youtube.com) origin: handles can't be
    // structured-cloned to the extension origin. The worker asks us to do file I/O.
    let dirHandle: FileSystemDirectoryHandle | undefined
    const openStreams = new Map<string, FileSystemWritableFileStream>()

    const closeStream = async (name: string) => {
        const s = openStreams.get(name)
        if (s) {
            openStreams.delete(name)
            await s.close()
        }
    }

    const nativeFSOp = async (m: any): Promise<any> => {
        const dir = dirHandle
        if (!dir) throw new Error("No directory selected")

        switch (m.op) {
            case "write": {
                let s = openStreams.get(m.name)
                if (!s) {
                    const fh = await dir.getFileHandle(m.name, { create: true })
                    s = await fh.createWritable({ keepExistingData: !m.truncate })
                    openStreams.set(m.name, s)
                }
                await s.write({ type: "write", position: m.offset, data: m.data })
                return
            }
            case "close":
                return closeStream(m.name)
            case "unlink":
                await closeStream(m.name)
                await dir.removeEntry(m.name).catch(() => {})
                return
            case "size":
                try { return (await (await dir.getFileHandle(m.name)).getFile()).size }
                catch { return -1 }
            case "stat":
                try {
                    const f = await (await dir.getFileHandle(m.name)).getFile()
                    return [f.size, f.lastModified / 1000]
                } catch { return null }
            case "getFile":
                return (await dir.getFileHandle(m.name)).getFile()
            case "writeFile": {
                const w = await (await dir.getFileHandle(m.name, { create: true })).createWritable()
                await w.write(m.data)
                await w.close()
                return
            }
            case "rename": {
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
                for await (const [n, h] of (dir as any).entries()) if (h.kind === "file") names.push(n)
                return names
            }
            default:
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
                    iframe_port.postMessage(message)
                    break
                case Messages.NativeFSSetting:
                    if (message.requestPicker) {
                        pendingNativeFS = (async () => {
                            dirHandle = undefined
                            try {
                                if ("showDirectoryPicker" in window) {
                                    dirHandle = await (window as unknown as { showDirectoryPicker: (opts?: { mode?: string }) => Promise<FileSystemDirectoryHandle> }).showDirectoryPicker({ mode: "readwrite" })
                                } else if (navigator.storage?.getDirectory) {
                                    dirHandle = await navigator.storage.getDirectory()
                                }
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
                        tweenContainerPosition(container, currentPosition)
                    }
                    break
                }
                case Messages.ClosePopup:
                    container.style.opacity = "0"

                    setTimeout(() => {
                        iframe.remove()
                        container.remove()
                    }, 750)

                    break
            }
        }

        iframe_port.postMessage({ type: Messages.VideoURL, dlurl: location.href })
    }

    iframe.src = chrome.runtime.getURL("/iframe.html")
    container.appendChild(iframe)
    document.body.appendChild(container)
}

start()