const BOOLEAN_INCOMPATIBLE_FLAGS = new Set([
    "-y",
    "-n",
    "-shortest",
    "-copyts",
    "-start_at_zero",
    "-hide_banner",
    "-nostdin",
    "-stats",
])

const VALUE_INCOMPATIBLE_FLAGS = new Set([
    "-i",
    "-f",
    "-map",
    "-movflags",
    "-fflags",
    "-avoid_negative_ts",
    "-muxdelay",
    "-muxpreload",
    "-max_interleave_delta",
    "-strict",
    "-headers",
    "-user_agent",
    "-cookies",
    "-http_proxy",
    "-protocol_whitelist",
    "-safe",
    "-hwaccel",
    "-init_hw_device",
    "-filter_hw_device",
    "-vaapi_device",
    "-threads",
    "-loglevel",
    "-v",
    "-progress",
])

function tokenizeArgs(input: string): string[] {
    const tokens: string[] = []
    let current = ""
    let quote: "'" | '"' | null = null
    let escaped = false
    let hasToken = false

    for (const ch of input) {
        if (escaped) {
            current += ch
            escaped = false
            hasToken = true
            continue
        }

        if (ch === "\\" && quote !== "'") {
            escaped = true
            hasToken = true
            continue
        }

        if (quote) {
            if (ch === quote) quote = null
            else current += ch
            continue
        }

        if (ch === "'" || ch === '"') {
            quote = ch
            hasToken = true
            continue
        }

        if (/\s/.test(ch)) {
            if (hasToken) {
                tokens.push(current)
                current = ""
                hasToken = false
            }
            continue
        }

        current += ch
        hasToken = true
    }

    if (hasToken) tokens.push(current)
    return tokens
}

export function parseFFmpegFlags(raw: string): { safe: string[]; blocked: string[] } {
    const tokens = tokenizeArgs(raw.trim())
    const safe: string[] = []
    const blocked: string[] = []
    let skipNext = false

    for (const tok of tokens) {
        if (skipNext) {
            skipNext = false
            if (!tok.startsWith("-")) continue
        }

        const eqIdx = tok.indexOf("=")
        const flag = eqIdx >= 0 ? tok.slice(0, eqIdx) : tok

        if (BOOLEAN_INCOMPATIBLE_FLAGS.has(flag)) {
            blocked.push(flag)
            continue
        }

        if (VALUE_INCOMPATIBLE_FLAGS.has(flag)) {
            blocked.push(flag)
            if (eqIdx < 0) skipNext = true
            continue
        }

        safe.push(tok)
    }

    return { safe, blocked: [...new Set(blocked)] }
}
