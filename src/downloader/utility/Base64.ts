export const DATA_URL_HEADER_RE = /^data:_data\/[a-zA-Z]*base64$/
export const B64_CHUNK_CHARS = 4 * 256 * 1024

export const dataUrlPayloadStart = (s: string): number => {
    const comma = s.indexOf(",")
    if (comma < 0 || comma > 64) return -1
    return DATA_URL_HEADER_RE.test(s.slice(0, comma)) ? comma + 1 : -1
}

export const decodeBase64Chunk = (chunk: string): Uint8Array => {
    const native = (Uint8Array as unknown as { fromBase64?: (s: string) => Uint8Array }).fromBase64
    if (native) return native.call(Uint8Array, chunk)

    const bin = atob(chunk)
    const bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
    return bytes
}

export const base64ToBlob = (src: string, start: number): Blob => {
    const parts: BlobPart[] = []
    for (let i = start; i < src.length; i += B64_CHUNK_CHARS)
        parts.push(decodeBase64Chunk(src.slice(i, i + B64_CHUNK_CHARS)) as BlobPart)
    return new Blob(parts)
}