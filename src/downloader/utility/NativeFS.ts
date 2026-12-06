import { Messages } from "src/Config"

// Worker-side RPC client. The directory handle lives in the content script
// (youtube.com origin) because handles can't be structured-cloned across origins.
// Requests go worker -> Iframe.ts -> content script (ui.init.ts) and responses
// come back the same way, carrying only cloneable data (ArrayBuffer, File, string).

let port: MessagePort
let nextId = 0

const pending = new Map<number, { resolve: (v: any) => void; reject: (e: Error) => void }>()

export const SetNativeFSPort = (p: MessagePort) => { port = p }

export const OnNativeFSResponse = (m: { id: number; result?: any; error?: string }) => {
    const p = pending.get(m.id)
    if (!p) return
    pending.delete(m.id)

    if (m.error) p.reject(new Error(m.error))
    else p.resolve(m.result)
}

export const NativeFS = <T = any>(
    op: string,
    args: Record<string, unknown> = {},
    transfer: Transferable[] = []
) => new Promise<T>((resolve, reject) => {
    const id = nextId++
    pending.set(id, { resolve, reject })
    port.postMessage({ type: Messages.NativeFSRequest, id, op, ...args }, transfer)
})