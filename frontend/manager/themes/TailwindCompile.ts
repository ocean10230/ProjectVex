import { compile } from "tailwindcss"
import i18n from "frontend/i18n"
import tailwindIndex from "tailwindcss/index.css?raw"
import tailwindPreflight from "tailwindcss/preflight.css?raw"
import tailwindTheme from "tailwindcss/theme.css?raw"
import tailwindUtilities from "tailwindcss/utilities.css?raw"

const TAILWIND_STYLESHEETS: Record<string, string> = {
    "tailwindcss": tailwindIndex,
    "tailwindcss/index.css": tailwindIndex,
    "tailwindcss/preflight.css": tailwindPreflight,
    "tailwindcss/theme.css": tailwindTheme,
    "tailwindcss/utilities.css": tailwindUtilities,
}

const PROJECT_THEME_REFERENCE = `@theme {
    --color-primary: #FF0000;
    --color-secondary: #ff2f55;
    --color-bg: #0D0D0D;
    --color-bg2: #111111;
    --color-s: #111;
    --color-s1: #1a1a1a;
    --color-s2: #1E1E1E;
    --color-border: #272727;
    --color-text: #F2F2F2;
    --color-muted: #7A7A7A;
    --color-accent-text: #fff;
}`

const TAILWIND_DIRECTIVE_RE = /@(?:apply|theme|utility|variant|custom-variant|reference)\b|@import\s+["']tailwindcss(?:\/[^"']*)?["']/

const compiledCache = new Map<string, string>()

export function needsTailwindCompile(css: string): boolean {
    return TAILWIND_DIRECTIVE_RE.test(css)
}

const STANDARD_AT_RULES = new Set([
    "import",
    "media",
    "supports",
    "keyframes",
    "-webkit-keyframes",
    "-moz-keyframes",
    "font-face",
    "layer",
    "page",
    "charset",
    "namespace",
    "container",
    "scope",
    "starting-style",
    "property",
    "apply",
    "theme",
    "utility",
    "variant",
    "custom-variant",
    "reference",
    "source",
    "plugin",
    "config",
])

const GetWarnings = (css: string): string[] => {
    const warnings: string[] = []
    const stripped = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, "")

    let depth = 0
    for (const ch of stripped) {
        if (ch === "{") depth++
        else if (ch === "}") depth--
        if (depth < 0) {
            warnings.push(i18n.t("settings.appearance.customThemes.warnings.unexpectedBrace"))
            break
        }
    }
    if (depth > 0) 
        warnings.push(i18n.t("settings.appearance.customThemes.warnings.unclosedBrace", { count: depth }))

    const atRuleMatches = stripped.matchAll(/@([a-zA-Z_-][\w-]*)/g)
    for (const match of atRuleMatches) {
        const rule = match[1].toLowerCase()
        if (!STANDARD_AT_RULES.has(rule)) warnings.push(i18n.t("settings.appearance.customThemes.warnings.unknownAtRule", { rule: match[1] }))
        
    }

    return warnings
}

export const compileStylings = async (css: string): Promise<TailwindCompileResult> => {
    const warnings = GetWarnings(css)

    if (!css.trim() || !needsTailwindCompile(css)) return { css, errors: [], warnings }

    const cached = compiledCache.get(css)
    if (cached !== undefined) return { css: cached, errors: [], warnings }
    

    const originalWarn = console.warn
    const capturedWarnings: string[] = []
    console.warn = (...args: unknown[]) => {
        capturedWarnings.push(args.map(String).join(" "))
        originalWarn.apply(console, args)
    }

    try {
        const hasRootImport = /@import\s+["']tailwindcss(?:\/index\.css)?["']|@reference\b/.test(css)
        const source = hasRootImport
            ? css
            : `@reference "tailwindcss";\n${PROJECT_THEME_REFERENCE}\n${css}`

        const compiler = await compile(source, {
            loadStylesheet: async (id, base) => {
                const normalized = id.replace(/^\.\//, "tailwindcss/")
                const content = TAILWIND_STYLESHEETS[id] ?? TAILWIND_STYLESHEETS[normalized]
                if (!content) throw new Error(`Unknown Tailwind stylesheet: ${id}`)
                return { path: normalized, base: base || "tailwindcss", content }
            },
        })

        const output = compiler.build([])

        if (compiledCache.size > 50) {
            const firstKey = compiledCache.keys().next().value
            if (firstKey !== undefined) compiledCache.delete(firstKey)
        }

        compiledCache.set(css, output)

        return { css: output, errors: [], warnings: [...warnings, ...capturedWarnings] }
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err)
        return { css: "", errors: [message], warnings: [...warnings, ...capturedWarnings] }
    } finally {
        console.warn = originalWarn
    }
}

export const compileTailwind = async (css: string): Promise<string> => {
    const result = await compileStylings(css)
    if (result.errors.length > 0) throw new Error(result.errors.join("\n"))
    return result.css
}
