export const getByteSize = (data: unknown): number => {
    if (!data) return 0
    if (ArrayBuffer.isView(data)) return data.byteLength
    if (data instanceof ArrayBuffer) return data.byteLength
    if (data instanceof Blob) return data.size
    if (typeof data === "string") {
        // Zero-allocation exact UTF-8 byte count (no TextEncoder buffer spike)
        let bytes = 0
        for (let i = 0; i < data.length; i++) {
            const code = data.charCodeAt(i)
            if (code < 0x80) bytes += 1
            else if (code < 0x800) bytes += 2
            else if (code >= 0xd800 && code <= 0xdbff) {
                bytes += 4
                i++
            } else bytes += 3
        }
        return bytes
    }
    return 0
}