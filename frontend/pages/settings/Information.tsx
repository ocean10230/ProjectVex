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
        <div className="wrapper about-page">
            <SettingHeader Title={t("settings.about.title")} Description={t("settings.about.description")} />

            {/* IDENTITY */}
            <div className="about-identity">
                <div className="about-logo">
                    <PlayIcon className="icon" />
                </div>
                <div className="about-meta">
                    <p className="about-name">
                        {manifest?.name || "ProjectVex"} {" "}
                        <span className="about-version">{manifest?.version_name || "0.0.0"}</span>
                    </p>
                   <p className="about-author">{t("settings.about.byAuthor")}</p>
                </div>
            </div>

            <button
                onClick={checkUpdate}
                disabled={updateStatus === "checking"}
                className="about-update-btn accent"
            >
                <RefreshCw className={`icon ${updateStatus === "checking" ? "spinning" : ""}`} />
                {updateStatus === "idle"    && t("settings.about.checkForUpdates")}
                {updateStatus === "checking" && t("settings.about.checking")}
                {updateStatus === "latest"   && t("settings.about.upToDate")}
                {updateStatus === "available" && <span>{t("settings.about.updateAvailable")}</span>}
            </button>

            <hr className="about-divider" />

            {/* LINKS */}
            <div className="about-links-section">
                <p className="about-links-title">{t("settings.about.links")}</p>
                <div className="about-links-list">
                    <a
                        href="https://projectvex.vercel.app/"
                        target="_blank"
                        className="about-link"
                    >
                        <div className="about-link-content">
                            <Globe className="about-link-icon" />
                            <div>
                                <p className="about-link-title">{t("settings.about.website.title")}</p>
                                <p className="about-link-desc">{t("settings.about.website.description")}</p>
                            </div>
                        </div>
                        <ExternalLink className="about-link-external" />
                    </a>
                    
                    <a
                        href="https://github.com/ocean10230/ProjectVex"
                        target="_blank"
                        className="about-link"
                    >
                        <div className="about-link-content">
                            <ExternalLink className="about-link-icon" />
                            <div>
                                <p className="about-link-title">{t("settings.about.sourceCode.title")}</p>
                                <p className="about-link-desc">{t("settings.about.sourceCode.description")}</p>
                            </div>
                        </div>
                        <ExternalLink className="about-link-external" />
                    </a>

                    <a
                        href="https://github.com/ocean10230/ProjectVex/issues"
                        target="_blank"
                        className="about-link"
                    >
                        <div className="about-link-content">
                            <Bug className="about-link-icon" />
                            <div>
                                <p className="about-link-title">{t("settings.about.reportBug.title")}</p>
                                <p className="about-link-desc">{t("settings.about.reportBug.description")}</p>
                            </div>
                        </div>
                        <ExternalLink className="about-link-external" />
                    </a>

                    <a
                        href="https://github.com/ocean10230/ProjectVex/releases"
                        target="_blank"
                        className="about-link"
                    >
                        <div className="about-link-content">
                            <Tag className="about-link-icon" />
                            <div>
                                <p className="about-link-title">{t("settings.about.changelog.title")}</p>
                                <p className="about-link-desc">{t("settings.about.changelog.description")}</p>
                            </div>
                        </div>
                        <ExternalLink className="about-link-external" />
                    </a>
                </div>
            </div>

            <hr className="about-divider" />

            <p className="about-legal">
{`
    Dependencies: ffmpeg, pyodide, tailwind, preact, zustand, xior,
    react-router-dom, react-hot-toast, brotli-dec-wasm, framer-motion, machineonamission/pyodide-http-fork
    `.replaceAll("\n", " ").replaceAll("-", "\u2011")
}

            </p>

            <p className="about-legal">
                {t("settings.about.licensePrefix", { name: manifest?.name || "ProjectVex" })}
                <a
                    href="https://polyformproject.org/licenses/noncommercial/1.0.0/"
                    target="_blank"
                    className="about-license-link"
                >
                    PolyForm Noncommercial 1.0.0
                </a>
                {t("settings.about.licenseSuffix")}
            </p>
        </div>
    )
}