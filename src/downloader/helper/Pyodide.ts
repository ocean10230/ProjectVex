import { loadPyodide, type PyodideInterface } from "pyodide"

var cached: null | PyodideInterface = null

export async function GetPyodide() {
    if (cached) return cached
    const base = new URL("/", self.location.href).toString()

    const pyodide = await loadPyodide({
        indexURL: base + "/libs/pyodide/",
        stdLibURL: base + "/libs/pyodide/python_stdlib.zip",
        lockFileURL: base + "/libs/pyodide/pyodide-lock.json",
        
    })

    cached = pyodide
    return pyodide
}

export function ResetPyodide() {
    cached = null
}