import { useEffect, useState } from "preact/hooks"
import { Check, RotateCcw } from "lucide-react"
import Switch from "components/ui/elements/Switch"
import CustomDropdown from "components/ui/elements/Dropdown"
import CustomCSSSection from "frontend/components/ui/pages/settings/CustomThemes"
import ThemeContext from "hooks/themes/Display"
import Notify from "components/Notify"
import { PositionGrid, PositionLabels } from "frontend/static/Labels"
import SettingHeader from "frontend/components/SettingHeader"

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

    const fontDropdownValue = showCustomFont
        ? "Custom..."
        : Context.Font || "Default"

    const applyCustomFont = () => {
        const parsed = handleURL(customFontInput)
        Context.SetFont(parsed)
        
        if (parsed) {
            setCustomFontInput(parsed)
            Notify(`Font set to ${parsed}`, Check)
        } else {
            setShowCustomFont(false)
            Notify("Font reset to default", Check)
        }
    }

    return (
        <div className="wrapper">
            <SettingHeader Title="Appearance" Description="Themes & visual preferences" />

            <div className="options list">
                <div className="z-99 option">
                    <p>UI Scale</p>
                    <CustomDropdown
                        value={Context.Scale.slice(0, 1).toUpperCase() + Context.Scale.slice(1)}
                        options={["Small", "Normal", "Large"]}
                        onChange={(v) => Context.SetScale(v.toLowerCase() as ScaleType)}
                    />
                </div>

                <div className="option">
                    <p>Theme</p>
                    <CustomDropdown
                        value={Context.Theme.slice(0, 1).toUpperCase() + Context.Theme.slice(1)}
                        options={["Dark", "Light"]}
                        onChange={(v) => Context.SetTheme(v.toLowerCase() as ThemeType)}
                    />
                </div>

                <div className="w-full flex flex-col gap-1.5 text-sm font-medium">
                    <div className="w-full justify-between flex items-center">
                        <div className="flex flex-col leading-3.5">
                            <p>UI Font</p>
                        </div>
                        <CustomDropdown
                            value={fontDropdownValue}
                            options={["Default", ...GoogleFonts, "Custom..."]}
                            onChange={(v) => {
                                if (v === "Default") {
                                    setShowCustomFont(false)
                                    setCustomFontInput("")
                                    Context.SetFont("")
                                } else if (v === "Custom...")
                                    setShowCustomFont(true)
                                else
                                    setShowCustomFont(false)
                                    Context.SetFont(v)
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
                                placeholder="Google Font name or URL (e.g. DM Sans)"
                                className="input flex-1 min-w-0 font-normal"
                            />
                            <button
                                type="button"
                                onClick={applyCustomFont}
                                className="px-2.5 py-1 rounded-lg text-xs font-medium bg-s2 border border-border hover:border-primary/60 transition-colors cursor-pointer shrink-0"
                            >
                                Apply
                            </button>
                        </div>
                    )}
                </div>

                <div className="w-full flex flex-col gap-1.5 text-sm font-medium">
                    <div className="w-full flex items-center justify-between">
                        <p>Letter spacing</p>
                        <div className="flex items-center gap-1.5 text-xs font-normal text-muted">
                            <span>
                                {Context.Tracking === 0
                                    ? "Default"
                                    : `${Context.Tracking > 0 ? "+" : ""}${Context.Tracking.toFixed(3)}em`}
                            </span>
                            {Context.Tracking !== 0 && (
                                <button
                                    type="button"
                                    title="Reset tracking"
                                    aria-label="Reset tracking"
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
                        aria-label="Font tracking"
                    />
                </div>

                <div className="w-full flex flex-col gap-1.5 text-sm font-medium">
                    <div className="w-full flex items-center justify-between">
                        <p>Line height</p>
                        <div className="flex items-center gap-1.5 text-xs font-normal text-muted">
                            <span>
                                {Context.Leading === 1.35 ? "Default" : Context.Leading.toFixed(2)}
                            </span>
                            {Context.Leading !== 1.35 && (
                                <button
                                    type="button"
                                    title="Reset leading"
                                    aria-label="Reset leading"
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
                        aria-label="Font leading"
                    />
                </div>

                <div className="compact:my-1 compact:mb-1.5 option">
                    <p>Color</p>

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
                        <p>Popup position</p>
                        <p className="compact:hidden text-xs font-normal text-muted">
                            {PositionLabels[Context.Position]}
                        </p>
                    </div>

                    <div
                        className="w-20 grid grid-cols-3 gap-px p-1"
                        role="radiogroup"
                        aria-label="Popup screen position"
                    >
                        {PositionGrid.map((pos, i) => (
                            <button
                                key={pos}
                                type="button"
                                role="switch"
                                title={PositionLabels[pos]}
                                aria-label={PositionLabels[pos]}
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
                        <p>Compact mode</p>
                        <p className="compact:hidden text-xs font-normal text-muted w-50">
                            Reduce unnecessary spaces and content to maximize the minimalism
                        </p>
                    </div>
                    <Switch
                        Checked={Context.Compacted}
                        OnChecked={(Checked) => Context.SetCompacted(Checked)}
                    />
                </div>

                <div className="option">
                    <div className="flex flex-col leading-3.5">
                        <p>Monaco CSS editor</p>
                        <p className="compact:hidden text-xs font-normal text-muted w-50">
                            Use the Monaco editor with syntax highlighting for custom CSS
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