import { useEffect, useState } from "preact/hooks"
import { useTranslation } from "react-i18next"
import { Power } from "lucide-react"

import SettingHeader from "frontend/components/SettingHeader"
import { FormatBytes } from "functions/Format"
import { GetAvailableMemory } from "functions/System"
import { ConsoleContext } from "hooks/utilities/Console"
import { VideoData } from "hooks/utilities/VideoData"
import { IsDevelopment } from "hooks/utilities/Development"
import { Messages } from "src/Config"

export function Instance() {
    const { t } = useTranslation()
    const isDev = IsDevelopment()
    const manifest = chrome.runtime?.getManifest?.()

    const video = VideoData((s) => s.video)
    const { Status, Processing } = ConsoleContext()

    const [memory, setMemory] = useState<SystemMemoryInfo | null>(null)

    useEffect(() => {
        GetAvailableMemory().then(setMemory).catch(() => {})
    }, [])

    const getStatusLabel = (code: number) => {
        if (code === 1) return t("settings.instance.states.running")
        if (code === 2) return t("settings.instance.states.finished")
        if (code === 3) return t("settings.instance.states.error")
        return t("settings.instance.states.idle")
    }

    const handleExit = () => {
        window.postMessage({ type: Messages.StopDownload }, "*")
        window.postMessage({ type: Messages.ClosePopup }, "*")
    }

    const version = manifest?.version_name || manifest?.version || "0.0.0"
    const environment = isDev ? t("settings.instance.values.development") : t("settings.instance.values.production")

    const rows: Array<{ label: string; value: string; danger?: boolean }> = [
        {
            label: t("settings.instance.fields.version"),
            value: `${version} - ${environment}`,
        },
        {
            label: t("settings.instance.fields.workerState"),
            value: getStatusLabel(Status),
            danger: Status === 3,
        },
        {
            label: t("settings.instance.fields.currentTask"),
            value: (Processing ? t(Processing) : t("settings.instance.states.idle")).replaceAll("...", ""),
        },
        {
            label: t("settings.instance.fields.videoId"),
            value: video?.id || t("settings.instance.values.none"),
        },
        {
            label: t("settings.instance.fields.memory"),
            value: memory
                ? (() => {
                    const usedBytes = Math.max(0, memory.totalBytes - memory.availableBytes)
                    return t("settings.instance.values.memoryFree", {
                        used: usedBytes > 0 ? FormatBytes(usedBytes) : "0GB",
                        available: FormatBytes(memory.availableBytes),
                        total: FormatBytes(memory.totalBytes),
                    })
                })()
                : t("common.unknown"),
        },
    ]

    return (
        <div className="wrapper flex flex-col gap-3">
            <SettingHeader
                Title={t("settings.instance.title")}
                Description={t("settings.instance.description")}
            />

            <div className="flex flex-col gap-1.5 rounded-lg bg-s1 border border-border p-2.5">
                {rows.map((row) => (
                    <div key={row.label} className="flex items-center justify-between gap-3 text-xs">
                        <span className="text-muted shrink-0">{row.label}</span>
                        <span
                            className={`truncate font-medium text-right ${row.danger ? "text-red-400" : ""}`}
                            title={row.value}
                        >
                            {row.value}
                        </span>
                    </div>
                ))}
            </div>

            <div className="flex flex-col gap-1.5 pt-1 pb-4">
                <button
                    type="button"
                    onClick={handleExit}
                    className="danger-btn w-full justify-center text-xs"
                >
                    <Power className="size-3.5 shrink-0" />
                    <span>{t("settings.instance.exitButton")}</span>
                </button>
                <p className="text-[11px] text-muted leading-3.5">
                    {t("settings.instance.exitHint")}
                </p>
            </div>
        </div>
    )
}
