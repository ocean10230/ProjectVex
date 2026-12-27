import { useState } from "react"
import { useTranslation } from "react-i18next"
import Dropdown from "components/ui/elements/Dropdown"
import Switch from "components/ui/elements/Switch"
import { VideoData } from "hooks/utilities/VideoData"
import PreferenceContext from "hooks/preferences/Youtube"
import { ModalContext } from "hooks/utilities/Modal"
import { parseFFmpegFlags } from "core/helper/FFmpegFlags"

const BLOCKED_ARGS = [
    "-f",
    "--format",
    "-o",
    "--output",
    "--merge-output-format",
    "--external-downloader",
    "--ffmpeg-location",
    "--paths",
    "-P",
]

const AUDIO_CONTAINERS = ["Original", "mp3", "m4a", "opus", "flac", "wav", "ogg"]

interface AdvancedOptionsPromptProps {
    type: FileType
}

export function AdvancedOptionsPrompt({ type }: AdvancedOptionsPromptProps) {
    const { t } = useTranslation()
    const [customFormat, setCustomFormat] = useState(() => VideoData.getState().customFormat)
    const [extraArgs, setExtraArgs] = useState(() => VideoData.getState().extraArgs)
    const [customFFmpegFlags, setCustomFFmpegFlags] = useState(() => VideoData.getState().customFFmpegFlags)
    const [remuxContainer, setRemuxContainer] = useState(() => VideoData.getState().remuxContainer)
    const [disableUncommonFiltering, setDisableUncommonFiltering] = useState(
        () => PreferenceContext.getState().DisableUncommonFiltering
    )

    const isAudio = type === "audio"
    const hasMuxerSettings = isAudio && remuxContainer !== "Original"

    const formatFlagList = (flags: string[]) => flags.length > 1
        ? `${flags.slice(0, -1).join(", ")} ${t("modals.advancedOptions.extraArgs.and")} ${flags.at(-1)}`
        : flags[0] ?? ""

    const matchedBlocked = extraArgs
        .split(/\s+/)
        .filter(Boolean)
        .map((token) => token.split("=")[0])
        .filter((flag) => BLOCKED_ARGS.includes(flag))

    const uniqueBlocked = [...new Set(matchedBlocked)]
    const formattedBlockedFlags = formatFlagList(uniqueBlocked)

    const { blocked: uniqueBlockedFFmpeg } = parseFFmpegFlags(customFFmpegFlags)
    const formattedBlockedFFmpegFlags = formatFlagList(uniqueBlockedFFmpeg)

    const originalLabel = t("modals.advancedOptions.remux.original")
    const containerOptions = AUDIO_CONTAINERS.map((c) => (c === "Original" ? originalLabel : c))
    const selectedContainerLabel = remuxContainer === "Original" ? originalLabel : remuxContainer

    const handleContainerChange = (value: string) => {
        setRemuxContainer(value === originalLabel ? "Original" : value)
    }

    const handleSave = (e: Event) => {
        e.preventDefault()
        if (uniqueBlocked.length > 0) return

        const videoState = VideoData.getState()
        videoState.setCustomFormat(customFormat.trim())
        videoState.setExtraArgs(extraArgs.trim())
        videoState.setCustomFFmpegFlags(customFFmpegFlags.trim())
        videoState.setRemuxContainer(isAudio ? remuxContainer : "Original")

        PreferenceContext.getState().SetDisableUncommonFiltering(disableUncommonFiltering)
        ModalContext.getState().SetDisplay(false)
    }

    return (
        <form id="vex-advanced-options-form" onSubmit={handleSave} className="advanced-options-form">
            <div className="field">
                <label className="field-label">
                    {t("modals.advancedOptions.customFormat.title")}
                </label>
                <p className="field-desc">
                    {t("modals.advancedOptions.customFormat.description")}
                </p>
                <input
                    value={customFormat}
                    onInput={(e) => setCustomFormat((e.target as HTMLInputElement).value)}
                    placeholder="bv*+ba/b"
                    className="input field-input"
                />
            </div>

            <div className="field">
                <label className="field-label">
                    {t("modals.advancedOptions.extraArgs.title")}
                </label>
                <input
                    value={extraArgs}
                    onInput={(e) => setExtraArgs((e.target as HTMLInputElement).value)}
                    placeholder="--write-subs --embed-thumbnail"
                    className="input field-input"
                />
                {uniqueBlocked.length > 0 ? (
                    <div className="field-warning">
                        {t("modals.advancedOptions.extraArgs.blockedWarning", { flags: formattedBlockedFlags })}
                    </div>
                ) : (
                    <p className="field-hint">
                        {t("modals.advancedOptions.extraArgs.hint")}
                    </p>
                )}
            </div>

            <div className="field">
                <label className="field-label">
                    {t("modals.advancedOptions.customFFmpegFlags.title")}
                </label>
                <input
                    value={customFFmpegFlags}
                    onInput={(e) => setCustomFFmpegFlags((e.target as HTMLInputElement).value)}
                    placeholder="-c:v libx264 -crf 23"
                    disabled={hasMuxerSettings}
                    className={`input field-input ${hasMuxerSettings ? "disabled" : ""}`}
                />
                {hasMuxerSettings ? (
                    <div className="field-warning">
                        {t("modals.advancedOptions.customFFmpegFlags.muxerWarning")}
                    </div>
                ) : uniqueBlockedFFmpeg.length > 0 ? (
                    <div className="field-warning">
                        {t("modals.advancedOptions.customFFmpegFlags.blockedWarning", { flags: formattedBlockedFFmpegFlags })}
                    </div>
                ) : (
                    <p className="field-hint">
                        {t("modals.advancedOptions.customFFmpegFlags.hint")}
                    </p>
                )}
            </div>

            <div className={`toggle-row ${!isAudio ? "disabled" : ""}`}>
                <div className="toggle-info">
                    <span className="toggle-title">
                        {t("modals.advancedOptions.remux.title")}
                    </span>
                    <span className="toggle-desc">
                        {isAudio ? t("modals.advancedOptions.remux.description") : t("modals.advancedOptions.remux.audioOnly")}
                    </span>
                </div>
                <Dropdown
                    options={containerOptions}
                    value={selectedContainerLabel}
                    onChange={handleContainerChange}
                    className="remux-dropdown"
                />
            </div>

            <div className="toggle-row">
                <div className="toggle-info">
                    <span className="toggle-title">
                        {t("modals.advancedOptions.filtering.title")}
                    </span>
                    <span className="toggle-desc">
                        {t("modals.advancedOptions.filtering.description")}
                    </span>
                </div>
                <Switch
                    Checked={disableUncommonFiltering}
                    OnChecked={setDisableUncommonFiltering}
                />
            </div>
        </form>
    )
}
