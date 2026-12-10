import { useEffect, useState } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { ArrowLeft, CheckCircle2, Download, Loader2, XCircle } from "lucide-react"
import { VideoData } from "hooks/utilities/VideoData"

interface ThumbnailLocationState {
    url?: string
    label?: string
    filename?: string
}

export function ThumbnailDownloading() {
    const navigate = useNavigate()
    const location = useLocation()
    const video = VideoData((state) => state.video)
    const state = (location.state as ThumbnailLocationState) || {}

    const url = state.url || ""
    const label = state.label || "Thumbnail"
    const filename = state.filename || `${(video?.snippet.title || video?.id || "thumbnail").replace(/[\\/:*?"<>|]/g, "_")}.jpg`

    const [status, setStatus] = useState<"downloading" | "done" | "error">("downloading")
    const [blobUrl, setBlobUrl] = useState<string>("")
    const [errorMsg, setErrorMsg] = useState<string>("")

    const triggerSave = (href: string) => {
        const a = document.createElement("a")
        a.href = href
        a.download = filename
        document.body.appendChild(a)
        a.click()
        a.remove()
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
                const res = await fetch(url)
                if (!res.ok) throw new Error(`HTTP ${res.status}`)
                const blob = await res.blob()
                if (cancelled) return

                objectUrl = URL.createObjectURL(blob)
                setBlobUrl(objectUrl)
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
    }, [url])

    return (
        <div className="flex flex-col w-full h-full p-4 gap-4 items-center justify-center bg-bg">
            <div className="flex flex-col items-center gap-3 w-full max-w-md bg-bg2 border border-border rounded-xl p-4">
                {url && (
                    <img
                        src={url}
                        alt={label}
                        className="w-full max-h-48 object-contain rounded-lg border border-border bg-black/20"
                    />
                )}

                <div className="flex items-center gap-2 text-sm font-medium">
                    {status === "downloading" && (
                        <>
                            <Loader2 className="size-4 animate-spin text-primary" />
                            <span>Downloading {label} thumbnail...</span>
                        </>
                    )}
                    {status === "done" && (
                        <>
                            <CheckCircle2 className="size-4 text-green-500" />
                            <span>Downloaded {label} thumbnail</span>
                        </>
                    )}
                    {status === "error" && (
                        <>
                            <XCircle className="size-4 text-red-500" />
                            <span>{errorMsg || "Download failed"}</span>
                        </>
                    )}
                </div>

                <div className="flex items-center gap-2 w-full mt-1">
                    <button
                        type="button"
                        onClick={() => navigate("/")}
                        className="flex-1 flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg bg-s1 hover:bg-s2 border border-border text-sm cursor-pointer"
                    >
                        <ArrowLeft className="size-4" />
                        <span>Back</span>
                    </button>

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
