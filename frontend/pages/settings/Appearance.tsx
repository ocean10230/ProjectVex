import { useEffect, useState } from "preact/hooks"
import { useTranslation } from "react-i18next"
import { Check, RotateCcw } from "lucide-react"
import Switch from "components/ui/elements/Switch"
import CustomDropdown from "components/ui/elements/Dropdown"
import CustomCSSSection from "components/ui/pages/settings/CustomThemes"
import ThemeContext from "hooks/themes/Display"
import Notify from "components/Notify"
import { PositionGrid } from "components/static/Labels"
import SettingHeader from "components/SettingHeader"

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

    const url = new URL(trimmed)

    if (url.hostname === "fonts.googleapis.com") {
        try {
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
    ["red", "swatch-red"],
    ["orange", "swatch-orange"],
    ["yellow", "swatch-yellow"],
    ["green", "swatch-green"],
    ["blue", "swatch-blue"],
    ["indigo", "swatch-indigo"],
    ["violet", "swatch-violet"],
    ["pink", "swatch-pink"]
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
            Notify("settings.appearance.fontSetNotify", Check, { font: parsed })
        } else {
            setShowCustomFont(false)
            Notify("settings.appearance.fontResetNotify", Check)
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
                <div className="option top-dropdown">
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

                <div className="appearance-group">
                    <div className="appearance-row">
                        <div className="descriptor">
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
                        <div className="custom-font-row">
                            <input
                                type="text"
                                value={customFontInput}
                                onInput={(e) => setCustomFontInput((e.currentTarget as HTMLInputElement).value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") applyCustomFont()
                                }}
                                placeholder={t("settings.appearance.customFontPlaceholder")}
                                className="input custom-font-input"
                            />
                            <button
                                type="button"
                                onClick={applyCustomFont}
                                className="custom-font-apply"
                            >
                                {t("common.apply")}
                            </button>
                        </div>
                    )}
                </div>

                <div className="appearance-group">
                    <div className="slider-header">
                        <p>{t("settings.appearance.letterSpacing")}</p>
                        <div className="slider-value-group">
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
                                    className="slider-reset-btn"
                                >
                                    <RotateCcw className="icon" />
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

                <div className="appearance-group">
                    <div className="slider-header">
                        <p>{t("settings.appearance.lineHeight")}</p>
                        <div className="slider-value-group">
                            <span>
                                {Context.Leading === 1.35 ? defaultLabel : Context.Leading.toFixed(2)}
                            </span>
                            {Context.Leading !== 1.35 && (
                                <button
                                    type="button"
                                    title={t("settings.appearance.resetLeading")}
                                    aria-label={t("settings.appearance.resetLeading")}
                                    onClick={() => Context.SetLeading(0)}
                                    className="slider-reset-btn"
                                >
                                    <RotateCcw className="icon" />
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

                <div className="option color-option">
                    <p>{t("settings.appearance.color")}</p>

                    <div className="color-swatch-list">
                        {Colors.map(([name, swatchClass]) => (
                            <button
                                key={name}
                                onClick={() => Context.SetColor(name)}
                                role="switch"
                                aria-checked={Context.Color === name}
                                className={[
                                    "color-swatch",
                                    swatchClass,
                                    Context.Color === name ? "selected" : "",
                                ].join(" ")}
                            />
                        ))}
                    </div>
                </div>

                <div className="option">
                    <div className="descriptor">
                        <p>{t("settings.appearance.popupPosition")}</p>
                        <p className="desc compact-hidden">
                            {t(`settings.appearance.positions.${Context.Position}`)}
                        </p>
                    </div>

                    <div
                        className="position-grid"
                        role="radiogroup"
                        aria-label={t("settings.appearance.popupPosition")}
                    >
                        {PositionGrid.map((pos) => (
                            <button
                                key={pos}
                                type="button"
                                role="switch"
                                title={t(`settings.appearance.positions.${pos}`)}
                                aria-label={t(`settings.appearance.positions.${pos}`)}
                                aria-checked={Context.Position === pos}
                                onClick={() => Context.SetPosition(pos)}
                                className={`position-cell ${Context.Position === pos ? "selected" : ""}`}
                            />
                        ))}
                    </div>
                </div>

                <div className="option">
                    <div className="descriptor">
                        <p>{t("settings.appearance.compactMode.title")}</p>
                        <p className="desc narrow compact-hidden">
                            {t("settings.appearance.compactMode.description")}
                        </p>
                    </div>
                    <Switch
                        Checked={Context.Compacted}
                        OnChecked={(Checked) => Context.SetCompacted(Checked)}
                    />
                </div>

                <div className="option">
                    <div className="descriptor">
                        <p>{t("settings.appearance.monacoEditor.title")}</p>
                        <p className="desc narrow compact-hidden">
                            {t("settings.appearance.monacoEditor.description")}
                        </p>
                    </div>
                    <Switch
                        Checked={Context.UseMonaco}
                        OnChecked={(Checked) => Context.SetUseMonaco(Checked)}
                    />
                </div>

                <hr className="appearance-divider" />

                <div className="custom-css-container">
                    <CustomCSSSection />
                </div>
            </div>
        </div>
    )
}