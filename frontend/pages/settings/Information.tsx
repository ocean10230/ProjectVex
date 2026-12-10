import ThemeContext from "hooks/themes/Display"
import { PlayIcon, ExternalLink, Tag, Bug, RefreshCw, Globe } from "lucide-react"
import { useState } from "react"
import { fetchLatestVersion } from "validation/UpdateChecker"

export function About() {
    const Context = ThemeContext()
    const manifest = chrome.runtime?.getManifest()

    const [updateStatus, setUpdateStatus] = useState<"idle" | "checking" | "latest" | "available">("idle")

    const checkUpdate = async () => {
        setUpdateStatus("checking")
        const latest = await fetchLatestVersion()
        if (!latest) return setUpdateStatus("idle")
        setUpdateStatus(latest === manifest.version ? "latest" : "available")
    }

    return (
        <div className="leading-4 h-full overflow-y-auto flex flex-col gap-4">
            {!Context.Compacted && <>
                <div>
                    <p className="font-medium">About</p>
                    <p className="text-sm text-muted">Extension info & credits</p>
                </div>
                <hr className="text-muted/20" />
            </>}

            {/* IDENTITY */}
            <div className="flex items-center gap-3">
                <div className="size-8 rounded-lg primary-element flex items-center justify-center shrink-0">
                    <PlayIcon className="fill-white size-4" />
                </div>
                <div className="flex flex-col">
                    <p className="font-semibold text-base leading-4.5 flex items-center gap-1">
                        {manifest?.name || "ProjectVex"} {" "}
                        <span className="text-xs text-muted leading-4 p-px px-1.25 bg-s1 rounded-md border border-muted/20">{manifest?.version_name || "0.0.0"}</span>
                    </p>
                   <p className="text-xs text-muted">by @ocean10230</p>
                </div>
            </div>

            <button
                onClick={checkUpdate}
                disabled={updateStatus === "checking"}
                className="text-xs accent"
            >
                <RefreshCw className={`size-3 ${updateStatus === "checking" ? "animate-spin" : ""}`} />
                {updateStatus === "idle"    && "Check for updates"}
                {updateStatus === "checking" && "Checking..."}
                {updateStatus === "latest"   && "Up to date"}
                {updateStatus === "available" && <span>Update available!</span>}
            </button>

            <hr className="text-muted/20" />

            {/* LINKS */}
            <div className="flex flex-col gap-1.5">
                <p className="text-xs text-muted font-medium uppercase tracking-wide">Links</p>
                <div className="flex flex-col gap-1.5">
                    <a
                        href="https://projectvex.vercel.app/"
                        target="_blank"
                        className="flex items-center justify-between p-2 px-3 rounded-lg bg-s1 border border-border hover:border-muted/40 transition-colors"
                    >
                        <div className="flex items-center gap-2">
                            <Globe className="size-3.5 text-muted" />
                            <div>
                                <p className="text-xs font-semibold">Website</p>
                                <p className="text-xs text-muted">View the official website of the project</p>
                            </div>
                        </div>
                        <ExternalLink className="size-3 text-muted" />
                    </a>
                    
                    <a
                        href="https://github.com/ocean10230/ProjectVex"
                        target="_blank"
                        className="flex items-center justify-between p-2 px-3 rounded-lg bg-s1 border border-border hover:border-muted/40 transition-colors"
                    >
                        <div className="flex items-center gap-2">
                            <ExternalLink className="size-3.5 text-muted" />
                            <div>
                                <p className="text-xs font-semibold">Source code</p>
                                <p className="text-xs text-muted">View source on Github</p>
                            </div>
                        </div>
                        <ExternalLink className="size-3 text-muted" />
                    </a>

                    <a
                        href="https://github.com/ocean10230/ProjectVex/issues"
                        target="_blank"
                        className="flex items-center justify-between p-2 px-3 rounded-lg bg-s1 border border-border hover:border-muted/40 transition-colors"
                    >
                        <div className="flex items-center gap-2">
                            <Bug className="size-3.5 text-muted" />
                            <div>
                                <p className="text-xs font-semibold">Report a bug</p>
                                <p className="text-xs text-muted">ProjectVex bug report</p>
                            </div>
                        </div>
                        <ExternalLink className="size-3 text-muted" />
                    </a>

                    <a
                        href="https://github.com/ocean10230/ProjectVex/releases"
                        target="_blank"
                        className="flex items-center justify-between p-2 px-3 rounded-lg bg-s1 border border-border hover:border-muted/40 transition-colors"
                    >
                        <div className="flex items-center gap-2">
                            <Tag className="size-3.5 text-muted" />
                            <div>
                                <p className="text-xs font-semibold">Changelog</p>
                                <p className="text-xs text-muted">Releases & patch notes</p>
                            </div>
                        </div>
                        <ExternalLink className="size-3 text-muted" />
                    </a>
                </div>
            </div>

            <hr className="text-muted/20" />

            <p className="text-xs text-muted/50 leading-4">
{`
    Dependencies: ffmpeg, pyodide, tailwind, preact, zustand, xior,
    react-router-dom, react-hot-toast, brotli-dec-wasm, framer-motion, machineonamission/pyodide-http-fork
    `.replaceAll("\n", " ").replaceAll("-", "\u2011")
}

            </p>

            <p className="text-xs text-muted/50 leading-4">
                {manifest?.name || "ProjectVex"} is an independent project made by @ocean10230 licensed under the {" "}
                <a
                    href="https://polyformproject.org/licenses/noncommercial/1.0.0/"
                    target="_blank"
                    className="underline underline-offset-2 hover:text-muted/80 transition-colors"
                >
                    PolyForm Noncommercial 1.0.0
                </a>{" "}
                license. Not affiliated with or endorsed by YouTube or Google LLC.
            </p>
        </div>
    )
}