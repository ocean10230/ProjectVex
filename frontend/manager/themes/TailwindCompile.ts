import { compile } from "tailwindcss"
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

export async function compileTailwindCSS(css: string): Promise<string> {
    if (!css.trim() || !needsTailwindCompile(css)) {
        return css
    }

    const cached = compiledCache.get(css)
    if (cached !== undefined) {
        return cached
    }

    const hasRootImport = /@import\s+["']tailwindcss(?:\/index\.css)?["']|@reference\b/.test(css)
    const source = hasRootImport
        ? css
        : `@reference "tailwindcss";\n${PROJECT_THEME_REFERENCE}\n${css}`

    const compiler = await compile(source, {
        loadStylesheet: async (id, base) => {
            const normalized = id.replace(/^\.\//, "tailwindcss/")
            const content = TAILWIND_STYLESHEETS[id] ?? TAILWIND_STYLESHEETS[normalized]
            if (!content) {
                throw new Error(`Unknown Tailwind stylesheet: ${id}`)
            }
            return { path: normalized, base: base || "tailwindcss", content }
        },
    })

    const output = compiler.build([])
    if (compiledCache.size > 50) {
        const firstKey = compiledCache.keys().next().value
        if (firstKey !== undefined) compiledCache.delete(firstKey)
    }
    compiledCache.set(css, output)
    return output
}
