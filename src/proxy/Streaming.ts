/// <reference lib="webworker" />

// Protocol: int[0] = status (or byte count), int[1] = header/error length, payload at byte 8
const SUCCESS_HEADER = -1
const SUCCESS_EOF = -2
const ERROR_EXCEPTION = -4

const PAYLOAD_OFFSET = 8
const MIN_BATCH = 256 * 1024

interface Connection {
    reader: ReadableStreamDefaultReader<Uint8Array> | null // null = no body
    intBuffer: Int32Array
    byteBuffer: Uint8Array
    chunk: Uint8Array // unsent part of the last read
    pending: Promise<ReadableStreamReadResult<Uint8Array>> | null
    done: boolean
}

const encoder = new TextEncoder()
const connections = new Map<number, Connection>()
let nextConnectionID = 1

const reply = (intBuffer: Int32Array, status: number): void => {
    Atomics.store(intBuffer, 0, status)
    Atomics.notify(intBuffer, 0)
}

const replyError = (intBuffer: Int32Array, byteBuffer: Uint8Array, error: unknown): void => {
    console.log("Request exception:", error)
    const bytes = encoder.encode(error instanceof Error ? error.message : String(error))
    const length = Math.min(bytes.length, byteBuffer.length)
    byteBuffer.set(bytes.subarray(0, length))
    Atomics.store(intBuffer, 1, length)
    reply(intBuffer, ERROR_EXCEPTION)
}

/** Read ahead by one chunk. The catch stops an unhandled rejection if nobody awaits it. */
const readAhead = (reader: ReadableStreamDefaultReader<Uint8Array>) => {
    const promise = reader.read()
    promise.catch(() => {})
    return promise
}

const close = (id: number): void => {
    const conn = connections.get(id)
    if (!conn) return
    connections.delete(id)
    conn.reader?.cancel().catch(() => {})
}

const open = async (url: string, params: RequestInit | undefined, buffer: SharedArrayBuffer): Promise<void> => {
    const intBuffer = new Int32Array(buffer)
    const byteBuffer = new Uint8Array(buffer, PAYLOAD_OFFSET)
    let reader: Connection["reader"] = null

    try {
        const response = await fetch(url, params)
        reader = response.body?.getReader() ?? null

        const connectionID = nextConnectionID++
        const header = encoder.encode(JSON.stringify({
            headers: [...response.headers],
            status: response.status,
            connectionID,
        }))
        
        byteBuffer.set(header)
        Atomics.store(intBuffer, 1, header.length)

        connections.set(connectionID, {
            reader, intBuffer, byteBuffer,
            chunk: new Uint8Array(0),
            pending: reader && readAhead(reader),
            done: !reader, // HEAD / 204 / 304 are fine, just empty
        })
        reply(intBuffer, SUCCESS_HEADER)
    } catch (error) {
        reader?.cancel().catch(() => {})
        replyError(intBuffer, byteBuffer, error)
    }
}

const getMore = async (id: number): Promise<void> => {
    const conn = connections.get(id)
    if (!conn) return

    const { reader, intBuffer, byteBuffer } = conn
    let written = 0

    try {
        while (written < byteBuffer.length) {
            if (conn.chunk.length === 0) {
                // send what we have once it's a decent size, don't wait on the network
                if (conn.done || written >= MIN_BATCH) break

                const result = await conn.pending!
                if (result.done) {
                    conn.done = true
                    conn.pending = null
                    break
                }
                conn.chunk = result.value
                conn.pending = readAhead(reader!)
            }

            const part = conn.chunk.subarray(0, byteBuffer.length - written)
            byteBuffer.set(part, written)
            written += part.length
            conn.chunk = conn.chunk.subarray(part.length)
        }

        if (written > 0) return reply(intBuffer, written)

        connections.delete(id)
        reply(intBuffer, SUCCESS_EOF)
    } catch (error) {
        close(id)
        replyError(intBuffer, byteBuffer, error)
    }
}

self.addEventListener("message", (event: MessageEvent<WorkerMessage>) => {
    const data = event.data

    if ("close" in data && data.close !== undefined) close(data.close)
    else if ("getMore" in data && data.getMore !== undefined) void getMore(data.getMore)
    else if ("url" in data) void open(data.url, data.fetchParams, data.buffer as SharedArrayBuffer)
})

postMessage("ready")