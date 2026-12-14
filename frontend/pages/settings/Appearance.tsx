import { useEffect, useState } from "preact/hooks"
import { useTranslation } from "react-i18next"
import { Check, RotateCcw } from "lucide-react"
import Switch from "components/ui/elements/Switch"
import CustomDropdown from "components/ui/elements/Dropdown"
import CustomCSSSection from "frontend/components/ui/pages/settings/CustomThemes"
import ThemeContext from "hooks/themes/Display"
import Notify from "components/Notify"
import { PositionGrid } from "frontend/static/Labels"
import SettingHeader from "frontend/components/SettingHeader"

const SCALES: ScaleType[] = ["small", "normal", "large"]
const THEMES: ThemeType[] = ["dark", "light"]

const GoogleFonts = [
    "Inter",
    "Roboto",
    "Open Sans",
    "Poppins",
    "Montserrat",
    "Lato",
    "Nunito",
    "Space Grotesk",
    "JetBrains Mono",
    "Fira Code",
]

const handleURL = (raw: string): string => {
    const trimmed = raw.trim()
    if (!trimmed) return ""

    if (trimmed.includes("fonts.googleapis.com")) {
        try {
            const url = new URL(trimmed)
            const familyParam = url.searchParams.get("family")
            if (familyParam) return familyParam.split(":")[0].replace(/\+/g, " ").trim()
            
        } catch {
            const match = trimmed.match(/[?&]family=([^&:]+)/)
            if (match?.[1]) return decodeURIComponent(match[1]).replace(/\+/g, " ").trim()
        }
    }

    return trimmed.replace(/^["']|["']$/g, "").replace(/["\\;{}]/g, "").trim()
}

const Colors: Array<[ColorType, string]> = [
    ["red", "bg-red-500"],
    ["orange", "bg-orange-400"],
    ["yellow", "bg-yellow-400"],
    ["green", "bg-green-400"],
    ["blue", "bg-blue-400"],
    ["indigo", "bg-indigo-400"],
    ["violet", "bg-violet-400"],
    ["pink", "bg-pink-400"]
]

export function Appearance() {
    const { t } = useTranslation()
    const Context = ThemeContext()
    const isPresetFont = Context.Font === "" || GoogleFonts.includes(Context.Font)
    const [showCustomFont, setShowCustomFont] = useState(!isPresetFont)
    const [customFontInput, setCustomFontInput] = useState(isPresetFont ? "" : Context.Font)

    useEffect(() => {
        if (Context.Font && !GoogleFonts.includes(Context.Font)) {
            setShowCustomFont(true)
            setCustomFontInput(Context.Font)
        }
    }, [Context.Font])

    const defaultLabel = t("common.default")
    const customLabel = t("common.custom")

    const fontDropdownValue = showCustomFont
        ? customLabel
        : Context.Font || defaultLabel

    const applyCustomFont = () => {
        const parsed = handleURL(customFontInput)
        Context.SetFont(parsed)
        
        if (parsed) {
            setCustomFontInput(parsed)
            Notify(t("settings.appearance.fontSetNotify", { font: parsed }), Check)
        } else {
            setShowCustomFont(false)
            Notify(t("settings.appearance.fontResetNotify"), Check)
        }
    }

    const getScaleLabel = (scale: ScaleType) => t(`settings.appearance.scales.${scale}`)
    const getThemeLabel = (theme: ThemeType) => t(`settings.appearance.themes.${theme}`)

    return (
        <div className="wrapper">
            <SettingHeader
                Title={t("settings.appearance.title")}
                Description={t("settings.appearance.description")}
            />

            <div className="options list">
                <div className="z-99 option">
                    <p>{t("settings.appearance.uiScale")}</p>
                    <CustomDropdown
                        value={getScaleLabel(Context.Scale)}
                        options={SCALES.map(getScaleLabel)}
                        onChange={(v) => {
                            const matched = SCALES.find((s) => getScaleLabel(s) === v)
                            if (matched) Context.SetScale(matched)
                        }}
                    />
                </div>

                <div className="option">
                    <p>{t("settings.appearance.theme")}</p>
                    <CustomDropdown
                        value={getThemeLabel(Context.Theme)}
                        options={THEMES.map(getThemeLabel)}
                        onChange={(v) => {
                            const matched = THEMES.find((th) => getThemeLabel(th) === v)
                            if (matched) Context.SetTheme(matched)
                        }}
                    />
                </div>

                <div className="w-full flex flex-col gap-1.5 text-sm font-medium">
                    <div className="w-full justify-between flex items-center">
                        <div className="flex flex-col leading-3.5">
                            <p>{t("settings.appearance.uiFont")}</p>
                        </div>
                        <CustomDropdown
                            value={fontDropdownValue}
                            options={[defaultLabel, ...GoogleFonts, customLabel]}
                            onChange={(v) => {
                                if (v === defaultLabel) {
                                    setShowCustomFont(false)
                                    setCustomFontInput("")
                                    Context.SetFont("")
                                } else if (v === customLabel)
                                    setShowCustomFont(true)
                                else {
                                    setShowCustomFont(false)
                                    Context.SetFont(v)
                                }
                            }}
                        />
                    </div>

                    {showCustomFont && (
                        <div className="flex items-center gap-1.5">
                            <input
                                type="text"
                                value={customFontInput}
                                onInput={(e) => setCustomFontInput((e.currentTarget as HTMLInputElement).value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") applyCustomFont()
                                }}
                                placeholder={t("settings.appearance.customFontPlaceholder")}
                                className="input flex-1 min-w-0 font-normal"
                            />
                            <button
                                type="button"
                                onClick={applyCustomFont}
                                className="px-2.5 py-1 rounded-lg text-xs font-medium bg-s2 border border-border hover:border-primary/60 transition-colors cursor-pointer shrink-0"
                            >
                                {t("common.apply")}
                            </button>
                        </div>
                    )}
                </div>

                <div className="w-full flex flex-col gap-1.5 text-sm font-medium">
                    <div className="w-full flex items-center justify-between">
                        <p>{t("settings.appearance.letterSpacing")}</p>
                        <div className="flex items-center gap-1.5 text-xs font-normal text-muted">
                            <span>
                                {Context.Tracking === 0
                                    ? defaultLabel
                                    : `${Context.Tracking > 0 ? "+" : ""}${Context.Tracking.toFixed(3)}em`}
                            </span>
                            {Context.Tracking !== 0 && (
                                <button
                                    type="button"
                                    title={t("settings.appearance.resetTracking")}
                                    aria-label={t("settings.appearance.resetTracking")}
                                    onClick={() => Context.SetTracking(0)}
                                    className="p-1 text-muted hover:text-text transition-colors cursor-pointer"
                                >
                                    <RotateCcw className="size-3" />
                                </button>
                            )}
                        </div>
                    </div>
                    <input
                        type="range"
                        min={-0.05}
                        max={0.15}
                        step={0.005}
                        value={Context.Tracking}
                        onInput={(e) => Context.SetTracking(parseFloat((e.currentTarget as HTMLInputElement).value))}
                        className="slider"
                        aria-label={t("settings.appearance.letterSpacing")}
                    />
                </div>

                <div className="w-full flex flex-col gap-1.5 text-sm font-medium">
                    <div className="w-full flex items-center justify-between">
                        <p>{t("settings.appearance.lineHeight")}</p>
                        <div className="flex items-center gap-1.5 text-xs font-normal text-muted">
                            <span>
                                {Context.Leading === 1.35 ? defaultLabel : Context.Leading.toFixed(2)}
                            </span>
                            {Context.Leading !== 1.35 && (
                                <button
                                    type="button"
                                    title={t("settings.appearance.resetLeading")}
                                    aria-label={t("settings.appearance.resetLeading")}
                                    onClick={() => Context.SetLeading(0)}
                                    className="p-1 text-muted hover:text-text transition-colors cursor-pointer"
                                >
                                    <RotateCcw className="size-3" />
                                </button>
                            )}
                        </div>
                    </div>
                    <input
                        type="range"
                        min={0.9}
                        max={2.0}
                        step={0.05}
                        value={Context.Leading === 0 ? 1.35 : Context.Leading}
                        onInput={(e) => Context.SetLeading(parseFloat((e.currentTarget as HTMLInputElement).value))}
                        className="slider"
                        aria-label={t("settings.appearance.lineHeight")}
                    />
                </div>

                <div className="compact:my-1 compact:mb-1.5 option">
                    <p>{t("settings.appearance.color")}</p>

                    <div className="flex items-center gap-1 compact:gap-0.5 transform">
                        {Colors.map(([name, bgClass]) => (
                            <button
                                key={name}
                                onClick={() => Context.SetColor(name)}
                                role="switch"
                                aria-checked={Context.Color === name}
                                className={[
                                    "size-5 rounded-full cursor-pointer border-2 transition-colors",
                                    bgClass,
                                    Context.Color === name ? "border-white" : "border-transparent",
                                ].join(" ")}
                            />
                        ))}
                    </div>
                </div>

                <div className="option">
                    <div className="flex flex-col leading-3.5">
                        <p>{t("settings.appearance.popupPosition")}</p>
                        <p className="compact:hidden text-xs font-normal text-muted">
                            {t(`settings.appearance.positions.${Context.Position}`)}
                        </p>
                    </div>

                    <div
                        className="w-20 grid grid-cols-3 gap-px p-1"
                        role="radiogroup"
                        aria-label={t("settings.appearance.popupPosition")}
                    >
                        {PositionGrid.map((pos, i) => (
                            <button
                                key={pos}
                                type="button"
                                role="switch"
                                title={t(`settings.appearance.positions.${pos}`)}
                                aria-label={t(`settings.appearance.positions.${pos}`)}
                                aria-checked={Context.Position === pos}
                                onClick={() => Context.SetPosition(pos)}
                                className={[
                                    "rounded-none w-full h-3 cursor-pointer transition-colors border",
                                    Context.Position === pos ? "bg-primary border-transparent" : "not-light:bg-s2 not-light:hover:bg-s1 bg-s1 hover:bg-s2 border-transparent hover:border-primary",
                                    i === 0 && "rounded-tl-md",
                                    i === 2 && "rounded-tr-md",
                                    i === 6 && "rounded-bl-md",
                                    i === 8 && "rounded-br-md",
                                    
                                ].join(" ")}
                            />
                        ))}
                    </div>
                </div>

                <div className="option">
                    <div className="flex flex-col leading-3.5">
                        <p>{t("settings.appearance.compactMode.title")}</p>
                        <p className="compact:hidden text-xs font-normal text-muted w-50">
                            {t("settings.appearance.compactMode.description")}
                        </p>
                    </div>
                    <Switch
                        Checked={Context.Compacted}
                        OnChecked={(Checked) => Context.SetCompacted(Checked)}
                    />
                </div>

                <div className="option">
                    <div className="flex flex-col leading-3.5">
                        <p>{t("settings.appearance.monacoEditor.title")}</p>
                        <p className="compact:hidden text-xs font-normal text-muted w-50">
                            {t("settings.appearance.monacoEditor.description")}
                        </p>
                    </div>
                    <Switch
                        Checked={Context.UseMonaco}
                        OnChecked={(Checked) => Context.SetUseMonaco(Checked)}
                    />
                </div>

                <hr className="text-muted/20 my-1" />

                <div className="pb-6">
                    <CustomCSSSection />
                </div>
            </div>
        </div>
    )
}