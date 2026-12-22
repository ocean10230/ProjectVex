
import { base64ToBlob, dataUrlPayloadStart } from "core/utility/Base64"

export const fetchAsBlob = async (file: string | URL | File | Blob): Promise<Blob> => {
    if (file instanceof Blob) return file

    if (typeof file === "string") {
        const start = dataUrlPayloadStart(file)
        if (start >= 0) return base64ToBlob(file, start)
    }

    const res = await fetch(file)
    if (!res.ok) throw new Error(`Failed to fetch ${String(file)} (${res.status})`)
    return res.blob()
}

export const ToObjectURL = async (src: string | URL | File | Blob): Promise<string> => URL.createObjectURL(await fetchAsBlob(src))