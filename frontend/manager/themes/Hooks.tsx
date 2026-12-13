import { useEffect } from "preact/hooks"
import { Messages } from "src/Config"
import ThemeContext from "hooks/themes/Display"
import CustomCSSContext from "hooks/themes/CustomCSS"
import { compileTailwindCSS } from "hooks/themes/TailwindCompile"

function getBaseStylesheets(): Array<HTMLLinkElement | HTMLStyleElement> {
    const head = document.head
    const tagged = Array.from(
        head.querySelectorAll<HTMLLinkElement | HTMLStyleElement>('[data-base-css="true"]')
    )
    if (tagged.length > 0) return tagged

    const discovered = Array.from(
        head.querySelectorAll<HTMLLinkElement | HTMLStyleElement>(
            'link[rel="stylesheet"]:not([data-custom-css-id]):not([data-google-font]), style[data-vite-dev-id]:not([data-custom-css-id])'
        )
    )
    for (const el of discovered) {
        el.setAttribute("data-base-css", "true")
    }
    return discovered
}

async function applyCSSLayers(layers: CSSLayer[], isCancelled: () => boolean) {
    const head = document.head
    if (!head) return

    const compiledLayers = await Promise.all(
        layers.map(async (layer) => {
            if (layer.isBase || !layer.enabled) return layer
            try {
                const compiled = await compileTailwindCSS(layer.css)
                return { ...layer, css: compiled }
            } catch (err) {
                console.warn("[CustomCSS] Tailwind compile error:", err)
                return layer
            }
        })
    )

    if (isCancelled()) return

    const baseElements = getBaseStylesheets()
    const activeCustomIds = new Set(compiledLayers.filter((l) => !l.isBase).map((l) => l.id))

    const existingCustom = Array.from(
        head.querySelectorAll<HTMLStyleElement>("style[data-custom-css-id]")
    )
    const customMap = new Map<string, HTMLStyleElement>()

    for (const el of existingCustom) {
        const id = el.getAttribute("data-custom-css-id")
        if (!id || !activeCustomIds.has(id)) {
            el.remove()
        } else {
            customMap.set(id, el)
        }
    }

    const orderedNodes: Array<HTMLLinkElement | HTMLStyleElement> = []

    for (const layer of compiledLayers) {
        if (layer.isBase) {
            for (const baseEl of baseElements) {
                baseEl.disabled = !layer.enabled
                orderedNodes.push(baseEl)
            }
            continue
        }

        let styleEl = customMap.get(layer.id)
        if (!styleEl) {
            styleEl = document.createElement("style")
            styleEl.setAttribute("data-custom-css-id", layer.id)
            head.appendChild(styleEl)
        }

        if (styleEl.textContent !== layer.css) {
            styleEl.textContent = layer.css
        }
        styleEl.disabled = !layer.enabled
        orderedNodes.push(styleEl)
    }

    const currentManaged = Array.from(head.children).filter(
        (el) => el.hasAttribute("data-base-css") || el.hasAttribute("data-custom-css-id")
    )

    const orderMatches =
        currentManaged.length === orderedNodes.length &&
        orderedNodes.every((node, idx) => currentManaged[idx] === node)

    if (!orderMatches) {
        for (const node of orderedNodes) {
            head.appendChild(node)
        }
    }
}

const GOOGLE_FONT_LINK_ID = "vex-google-font"
const TYPOGRAPHY_STYLE_ID = "vex-typography-style"

const SCALE_FACTORS: Record<ScaleType, number> = {
    small: 0.85,
    normal: 1,
    large: 1.15,
}

function applyTypographyAdjustments(tracking: number, leading: number) {
    const existing = document.getElementById(TYPOGRAPHY_STYLE_ID) as HTMLStyleElement | null

    if (tracking === 0 && leading === 0) {
        existing?.remove()
        return
    }

    const rules: string[] = []
    if (tracking !== 0) {
        rules.push(`body { letter-spacing: ${tracking}em; }`)
    }
    if (leading !== 0) {
        rules.push(`body, body [class*="leading-"]:not(.leading-0) { line-height: ${leading}; }`)
    }

    const styleEl = existing ?? document.createElement("style")
    styleEl.id = TYPOGRAPHY_STYLE_ID
    styleEl.setAttribute("data-google-font", "true")
    styleEl.textContent = rules.join("\n")
    if (!existing && document.head) {
        document.head.appendChild(styleEl)
    }
}

function applyGoogleFont(fontName: string) {
    const clean = fontName.replace(/["\\;{}]/g, "").trim()
    const head = document.head
    const existing = document.getElementById(GOOGLE_FONT_LINK_ID) as HTMLLinkElement | null

    if (!clean) {
        existing?.remove()
        document.documentElement.style.removeProperty("--font-sans")
        document.body.style.fontFamily = ""
        return
    }

    const encoded = encodeURIComponent(clean).replace(/%20/g, "+")
    const primaryHref = `https://fonts.googleapis.com/css2?family=${encoded}:wght@400;500;600;700&display=swap`
    const fallbackHref = `https://fonts.googleapis.com/css2?family=${encoded}&display=swap`

    const link = existing ?? document.createElement("link")
    link.id = GOOGLE_FONT_LINK_ID
    link.rel = "stylesheet"
    link.setAttribute("data-google-font", "true")
    link.onerror = () => {
        if (link.href !== fallbackHref) {
            link.href = fallbackHref
        }
    }
    if (link.href !== primaryHref) {
        link.href = primaryHref
    }
    if (!existing && head) {
        head.appendChild(link)
    }

    const stack = `"${clean}", ui-sans-serif, system-ui, sans-serif`
    document.documentElement.style.setProperty("--font-sans", stack)
    document.body.style.fontFamily = stack
}

export default function ThemeHandlers() {
    const Theme = ThemeContext()
    const layers = CustomCSSContext((s) => s.layers)

    useEffect(() => { window.postMessage({ type: Messages.IframePosition, Position: Theme.Position })}, [Theme.Position])
    useEffect(() => {
        document.documentElement.style.zoom = String(SCALE_FACTORS[Theme.Scale] ?? 1)
        window.postMessage({ type: Messages.IframeScale, Scale: Theme.Scale })
    }, [Theme.Scale])
    useEffect(() => document.body.setAttribute("color", Theme.Color), [Theme.Color])
    useEffect(() => document.body.setAttribute("theme", Theme.Theme), [Theme.Theme])
    useEffect(() => {
        const list = document.body.classList
        if (Theme.Compacted) list.add("compact")
        else list.remove("compact")
    }, [Theme.Compacted])
    useEffect(() => applyGoogleFont(Theme.Font), [Theme.Font])
    useEffect(() => applyTypographyAdjustments(Theme.Tracking, Theme.Leading), [Theme.Tracking, Theme.Leading])

    useEffect(() => {
        let cancelled = false
        void applyCSSLayers(layers, () => cancelled)
        return () => {
            cancelled = true
        }
    }, [layers])
}