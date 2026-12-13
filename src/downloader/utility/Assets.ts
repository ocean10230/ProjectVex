import { Debugger } from "core/helper/Debug"
import brotliInit from "brotli-dec-wasm"
import axios from "xior"

export const GetAssets = (Path: string) => new URL(Path, self.location.origin).toString()

export const DecompressBrotli = async (response: Response): Promise<Uint8Array> => {
    const compressed = new Uint8Array(await response.arrayBuffer())
    const brotli = await brotliInit
    return brotli.decompress(compressed)
}

export const GetDecompressedModule = async (path: `${string}.br`, mime?: string, raw?: boolean): Promise<string | Uint8Array> => {
    if (!path.endsWith(".br")) throw new Error(`Invalid path "${path}". Expected a .br file.`)
    
    const response = await fetch(GetAssets(path))
    if (!response.ok) throw new Error(`Failed to fetch asset "${path}": ${response.status} ${response.statusText}`)

    const bytes = await DecompressBrotli(response)
    if (raw) return bytes

    const mimeType = path.endsWith(".wasm.br") ? "application/wasm" : "application/javascript"
    return URL.createObjectURL(new Blob([bytes as BlobPart], { type: mime || mimeType }))
}

export const GetWheel = async (Debug: Debugger, name: string) => {
    Debug.Log("Loading library " + name)
    const Response = await axios.get(`https://pypi.org/pypi/${name}/json`)
    const Library = Response.data.urls.find((file: { url: string, packagetype: string }) => file.packagetype === "bdist_wheel")
    return Library.url
}