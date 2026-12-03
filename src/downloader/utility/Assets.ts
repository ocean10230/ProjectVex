import brotliInit from "brotli-dec-wasm"
export const GetAssets = (Path: string) => new URL(Path, self.location.origin).toString()

const DecompressBrotli = async (response: Response): Promise<Uint8Array> => {
    const compressed = new Uint8Array(await response.arrayBuffer())
    const brotli = await brotliInit
    return brotli.decompress(compressed)
}

export const GetDecompressedModule = async (path: `${string}.br`): Promise<string> => {
    if (!path.endsWith(".br")) throw new Error(`Invalid path "${path}". Expected a .br file.`)
    
    const response = await fetch(GetAssets(path))
    if (!response.ok) throw new Error(`Failed to fetch asset "${path}": ${response.status} ${response.statusText}`)

    const bytes = await DecompressBrotli(response)
    const mimeType = path.endsWith(".wasm.br") ? "application/wasm" : "application/javascript"

    return URL.createObjectURL(new Blob([bytes as BlobPart], { type: mimeType }))
}