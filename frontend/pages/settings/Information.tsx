import SettingHeader from "frontend/components/SettingHeader"
import { PlayIcon, ExternalLink, Tag, Bug, RefreshCw, Globe } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { fetchLatestVersion } from "validation/UpdateChecker"

export function About() {
    const { t } = useTranslation()
    const manifest = chrome.runtime?.getManifest()

    const [updateStatus, setUpdateStatus] = useState<"idle" | "checking" | "latest" | "available">("idle")

    const checkUpdate = async () => {
        setUpdateStatus("checking")
        const latest = await fetchLatestVersion()
        if (!latest) return setUpdateStatus("idle")
        setUpdateStatus(latest === manifest.version ? "latest" : "available")
    }

    return (
        <div className="wrapper flex flex-col gap-4">
            <SettingHeader Title={t("settings.about.title")} Description={t("settings.about.description")} />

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
                   <p className="text-xs text-muted">{t("settings.about.byAuthor")}</p>
                </div>
            </div>

            <button
                onClick={checkUpdate}
                disabled={updateStatus === "checking"}
                className="text-xs accent"
            >
                <RefreshCw className={`size-3 ${updateStatus === "checking" ? "animate-spin" : ""}`} />
                {updateStatus === "idle"    && t("settings.about.checkForUpdates")}
                {updateStatus === "checking" && t("settings.about.checking")}
                {updateStatus === "latest"   && t("settings.about.upToDate")}
                {updateStatus === "available" && <span>{t("settings.about.updateAvailable")}</span>}
            </button>

            <hr className="text-muted/20" />

            {/* LINKS */}
            <div className="flex flex-col gap-1.5">
                <p className="text-xs text-muted font-medium uppercase tracking-wide">{t("settings.about.links")}</p>
                <div className="flex flex-col gap-1.5">
                    <a
                        href="https://projectvex.vercel.app/"
                        target="_blank"
                        className="flex items-center justify-between p-2 px-3 rounded-lg bg-s1 border border-border hover:border-muted/40 transition-colors"
                    >
                        <div className="flex items-center gap-2">
                            <Globe className="size-3.5 text-muted" />
                            <div>
                                <p className="text-xs font-semibold">{t("settings.about.website.title")}</p>
                                <p className="text-xs text-muted">{t("settings.about.website.description")}</p>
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
                                <p className="text-xs font-semibold">{t("settings.about.sourceCode.title")}</p>
                                <p className="text-xs text-muted">{t("settings.about.sourceCode.description")}</p>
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
                                <p className="text-xs font-semibold">{t("settings.about.reportBug.title")}</p>
                                <p className="text-xs text-muted">{t("settings.about.reportBug.description")}</p>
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
                                <p className="text-xs font-semibold">{t("settings.about.changelog.title")}</p>
                                <p className="text-xs text-muted">{t("settings.about.changelog.description")}</p>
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
                {t("settings.about.licensePrefix", { name: manifest?.name || "ProjectVex" })}
                <a
                    href="https://polyformproject.org/licenses/noncommercial/1.0.0/"
                    target="_blank"
                    className="underline underline-offset-2 hover:text-muted/80 transition-colors"
                >
                    PolyForm Noncommercial 1.0.0
                </a>
                {t("settings.about.licenseSuffix")}
            </p>
        </div>
    )
}