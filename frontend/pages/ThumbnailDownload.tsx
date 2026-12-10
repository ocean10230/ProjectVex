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
            await navigator.clipboard.write([
                new ClipboardItem({ [blobData.type || "image/png"]: blobData })
            ])
            setCopied(true)
            setTimeout(() => setCopied(false), 2000)
        } catch {
            // Fallback: copy URL if image clipboard write is not supported
            try {
                await navigator.clipboard.writeText(url)
                setCopied(true)
                setTimeout(() => setCopied(false), 2000)
            } catch {
                // Ignore clipboard errors
            }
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
        <div className="flex flex-col w-full h-full p-4 gap-4 items-center justify-center bg-bg">
            <div className="flex flex-col gap-3 w-full max-w-md bg-bg2 border border-border rounded-xl p-4 shadow-sm">

                {/* Preview */}
                <div className="relative w-full h-48 rounded-lg border border-border bg-black/20 overflow-hidden flex items-center justify-center">
                    {url && !imgError ? (
                        <img
                            src={url}
                            alt={label}
                            onLoad={(e) => {
                                const img = e.currentTarget
                                if (img.naturalWidth && img.naturalHeight) {
                                    setDimensions({ width: img.naturalWidth, height: img.naturalHeight })
                                }
                            }}
                            onError={() => setImgError(true)}
                            className="w-full h-full object-contain"
                        />
                    ) : (
                        <div className="flex flex-col items-center gap-1.5 text-xs opacity-60">
                            <ImageIcon className="size-8" />
                            <span>Preview unavailable</span>
                        </div>
                    )}

                    {status === "downloading" && (
                        <div className="absolute inset-0 bg-black/40 backdrop-blur-[1px] flex items-center justify-center">
                            <Loader2 className="size-6 animate-spin text-primary" />
                        </div>
                    )}
                </div>

                <div className="flex items-center gap-2 min-w-0">
                    <ImageIcon className="size-4 text-primary shrink-0" />
                    <span className="text-sm font-semibold truncate" title={filename}>
                        {filename}
                    </span>
                </div>

                {/* Metadata & Status */}
                <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 font-medium min-w-0">
                        {status === "downloading" && (
                            <>
                                <Loader2 className="size-4 animate-spin text-primary shrink-0" />
                                <span className="truncate">Downloading thumbnail...</span>
                            </>
                        )}
                        {status === "done" && (
                            <>
                                <CheckCircle2 className="size-4 text-green-500 shrink-0" />
                                <span className="truncate">Download complete</span>
                            </>
                        )}
                        {status === "error" && (
                            <>
                                <XCircle className="size-4 text-red-500 shrink-0" />
                                <span className="truncate text-red-400" title={errorMsg}>
                                    {errorMsg || "Download failed"}
                                </span>
                            </>
                        )}
                    </div>

                    {(dimensions || blobData) && (
                        <span className="opacity-65 shrink-0 tabular-nums">
                            {[
                                dimensions ? `${dimensions.width}×${dimensions.height}` : null,
                                blobData ? formatBytes(blobData.size) : null,
                            ]
                                .filter(Boolean)
                                .join(" • ")}
                        </span>
                    )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 w-full mt-1">
                    <button
                        type="button"
                        onClick={() => window.postMessage({ type: Messages.ClosePopup }, "*")}
                        className="flex-1 flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg bg-s1 hover:bg-s2 border border-border text-sm cursor-pointer"
                    >
                        <X className="size-4" />
                        <span>Close</span>
                    </button>

                    {status === "error" && url && (
                        <button
                            type="button"
                            onClick={() => setAttempt((a) => a + 1)}
                            className="flex-1 accent"
                        >
                            <RotateCcw className="size-4" />
                            <span>Retry</span>
                        </button>
                    )}

                    {status === "done" && blobData && (
                        <button
                            type="button"
                            onClick={handleCopyImage}
                            className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-s1 hover:bg-s2 border border-border text-sm cursor-pointer"
                            title="Copy image to clipboard"
                        >
                            {copied ? <Check className="size-4 text-green-500" /> : <Copy className="size-4" />}
                            <span>{copied ? "Copied" : "Copy"}</span>
                        </button>
                    )}

                    {status === "done" && blobUrl && (
                        <button
                            type="button"
                            onClick={() => triggerSave(blobUrl)}
                            className="flex-1 accent"
                        >
                            <Download className="size-4" />
                            <span>Save Again</span>
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
}
