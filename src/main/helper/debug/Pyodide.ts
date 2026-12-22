import type { Debugger } from "../Debug"

let stdout_buf: number[] = []
let stderr_buf: number[] = []

const decoder = new TextDecoder('utf-8')
const delimiters = [0x0a, 0x0d]

export const StandardHandler = (Debug: Debugger, byte: number, mode: "stderr" | "stdout") => {
    if (delimiters.includes(byte)) {
        const chunk = new Uint8Array(mode === "stdout" ? stdout_buf : stderr_buf)
        const text = decoder.decode(chunk)

        if (mode === "stdout") stdout_buf = []
        else stderr_buf = []

        Debug.Log("Pyodide:", text)
    } else
        if (mode === "stdout") stdout_buf.push(byte)
        else stderr_buf.push(byte)
}