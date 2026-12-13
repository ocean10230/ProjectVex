import { useCallback, useEffect, useState } from "react"
import { useLocation } from "react-router-dom"
import { Check, CheckCircle2, Copy, Download, Image as ImageIcon, Loader2, RotateCcw, X, XCircle } from "lucide-react"
import { VideoData } from "hooks/utilities/VideoData"
import { Messages } from "src/Config"

function formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function ThumbnailDownloading() {
    const location = useLocation()
    const video = VideoData((state) => state.video)
    const state = (location.state as ThumbnailLocationState) || {}

    const url = state.url || ""
    const label = state.label || "Thumbnail"
    const filename = state.filename || `${(video?.snippet.title || video?.id || "thumbnail").replace(/[\\/:*?"<>|]/g, "_")}.jpg`

    const [status, setStatus] = useState<"downloading" | "done" | "error">("downloading")
    const [blobUrl, setBlobUrl] = useState<string>("")
    const [blobData, setBlobData] = useState<Blob | null>(null)
    const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null)
    const [errorMsg, setErrorMsg] = useState<string>("")
    const [copied, setCopied] = useState(false)
    const [imgError, setImgError] = useState(false)
    const [attempt, setAttempt] = useState(0)

    const triggerSave = useCallback((href: string) => {
        const a = document.createElement("a")
        a.href = href
        a.download = filename
        document.body.appendChild(a)
        a.click()
        a.remove()
    }, [filename])

    const handleCopyImage = async () => {
        if (!blobData) return
        try {
            await navigator.clipboard.write([ new ClipboardItem({ [blobData.type || "image/png"]: blobData }) ])
            setCopied(true)
            setTimeout(() => setCopied(false), 2000)
        } catch {
            try {
                await navigator.clipboard.writeText(url)
                setCopied(true)
                setTimeout(() => setCopied(false), 2000)
            } catch {}
        }
    }

    useEffect(() => {
        if (!url) {
            setStatus("error")
            setErrorMsg("No thumbnail URL provided.")
            return
        }

        let objectUrl = ""
        let cancelled = false

        const run = async () => {
            try {
                setStatus("downloading")
                setErrorMsg("")
                setBlobData(null)
                const res = await fetch(url)
                if (!res.ok) throw new Error(`HTTP ${res.status}`)
                const blob = await res.blob()
                if (cancelled) return

                objectUrl = URL.createObjectURL(blob)
                setBlobUrl(objectUrl)
                setBlobData(blob)
                setStatus("done")
                triggerSave(objectUrl)
            } catch (err) {
                if (cancelled) return
                setStatus("error")
                setErrorMsg(err instanceof Error ? err.message : "Failed to download thumbnail")
            }
        }

        run()

        return () => {
            cancelled = true
            if (objectUrl) URL.revokeObjectURL(objectUrl)
        }
    }, [url, attempt, triggerSave])

    return (
        <div className="thumbnail">
            <div className="modal">
                <div className="preview">
                    {url && !imgError ? (
                        <img
                            src={url}
                            alt={label}
                            onLoad={(e) => {
                                const img = e.currentTarget
                                if (img.naturalWidth && img.naturalHeight)
                                    setDimensions({ width: img.naturalWidth, height: img.naturalHeight })
                                
                            }}
                            onError={() => setImgError(true)}
                            className="image"
                        />
                    ) : (
                        <div className="fallback">
                            <ImageIcon className="icon" />
                            <span>Preview unavailable</span>
                        </div>
                    )}

                    {status === "downloading" && (
                        <div className="overlay">
                            <Loader2 className="spinner" />
                        </div>
                    )}
                </div>

                <div className="filename">
                    <ImageIcon className="icon" />
                    <span className="name" title={filename}>
                        {filename}
                    </span>
                </div>

                <div className="status">
                    <div className="info">
                        {status === "downloading" && (
                            <>
                                <Loader2 className="icon loading" />
                                <span className="text">Downloading thumbnail...</span>
                            </>
                        )}
                        {status === "done" && (
                            <>
                                <CheckCircle2 className="icon success" />
                                <span className="text">Download complete</span>
                            </>
                        )}
                        {status === "error" && (
                            <>
                                <XCircle className="icon error" />
                                <span className="text error" title={errorMsg}>
                                    {errorMsg || "Download failed"}
                                </span>
                            </>
                        )}
                    </div>

                    {(dimensions || blobData) && (
                        <span className="meta">
                            {[
                                dimensions ? `${dimensions.width}×${dimensions.height}` : null,
                                blobData ? formatBytes(blobData.size) : null,
                            ]
                                .filter(Boolean)
                                .join(" • ")}
                        </span>
                    )}
                </div>

                <div className="actions">
                    <button
                        type="button"
                        onClick={() => window.postMessage({ type: Messages.ClosePopup }, "*")}
                        className="btn fill"
                    >
                        <X className="icon" />
                        <span>Close</span>
                    </button>

                    {status === "error" && url && (
                        <button
                            type="button"
                            onClick={() => setAttempt((a) => a + 1)}
                            className="fill accent"
                        >
                            <RotateCcw className="icon" />
                            <span>Retry</span>
                        </button>
                    )}

                    {status === "done" && blobData && (
                        <button
                            type="button"
                            onClick={handleCopyImage}
                            className="btn copy"
                            title="Copy image to clipboard"
                        >
                            {copied ? <Check className="icon copied" /> : <Copy className="icon" />}
                            <span>{copied ? "Copied" : "Copy"}</span>
                        </button>
                    )}

                    {status === "done" && blobUrl && (
                        <button
                            type="button"
                            onClick={() => triggerSave(blobUrl)}
                            className="fill accent"
                        >
                            <Download className="icon" />
                            <span>Save Again</span>
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
}
