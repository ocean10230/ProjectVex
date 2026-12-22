import type { PyodideInterface } from "pyodide"
import { Debug, Promises, Request } from "./Downloader"
import { GetAssets, GetDecompressedModule, GetWheel } from "../utility/Assets"
import { General, Messages } from "src/Config"
import { StandardHandler } from "../helper/debug/Pyodide"
import { Config, ffmpeg } from "./FFmpeg"
import { NativeFS } from "../utility/handler/NativeFS"

import PythonScript from "core/core/Download.py?raw"

export const InitLibs = async (pyodide: PyodideInterface) => {
    const wheelsPromise = Promise.all([ GetWheel(Debug, 'yt-dlp'), GetWheel(Debug, 'yt-dlp-ytse') ])

    pyodide.FS.mkdirTree("/usr/lib")
    pyodide.FS.mkdirTree("/lib/python3.12/site-packages/pyodide_http_fork")
    Request.postMessage({ type: Messages.RuntimeInitialization })
    Debug.Log("Loading cryptography and HTTP proxy libraries...")

    await Promise.all([
        ...["libcrypto.so", "libssl.so"].map(async f => {
            const decompressed = await GetDecompressedModule(
                `/libs/pyodide/openssl-1.1.1w/${f}.br`,
                "application/octet-stream",
                true
            )
            pyodide.FS.writeFile(`/usr/lib/${f}`, decompressed)
        }),
        ...["__init__.py", "_core.py", "_requests.py", "_streaming.py", "_urllib.py"].map(async f => pyodide.FS.writeFile(
            `/lib/python3.12/site-packages/pyodide_http_fork/${f}`,
            await (
                await fetch(
                    GetAssets(`/libs/pyodide_http_fork/pyodide_http/${f}`)
                )
            ).text()
        ))
    ])

    await Promise.all([
        pyodide.loadPackage(await  wheelsPromise),
        pyodide.loadPackage(GetAssets(`/libs/pyodide/openssl-1.1.1w/ssl.whl`))
    ])

    Debug.Log("Fully initialized python runtime")
}

export const InitGlobal = async (pyodide: PyodideInterface) => {
    Debug.Log("Setting globals and handlers...")
    pyodide.globals.set("url", await Promises.URL.Promise)
    pyodide.globals.set("Destination", General.OutputFolder)
    pyodide.globals.set("DesiredFormat", Promises.Format.Promise)
    pyodide.globals.set("OutputTemplate", Promises.FileName.Promise)
    pyodide.globals.set("ExtraYTDLPArgs", Promises.ExtraArgs.Promise)
    pyodide.globals.set("DesiredRemuxFormat", Promises.RemuxContainer.Promise)
    pyodide.globals.set("IsAudioMode", Promises.IsAudio.Promise)

    pyodide.setStdin({error: true});
    pyodide.setStdout({raw: (byte) => StandardHandler(Debug, byte, "stdout")})
    pyodide.setStderr({raw: (byte) => StandardHandler(Debug, byte, "stderr")})
}

export const Download = async (pyodide: PyodideInterface) => {
    const nativeFSMountPromise = Promises.Settings.Promise.then((nativeFSConfig) => {
        if (nativeFSConfig.useNativeFS) {
            Config.UseNativeFS = true
            Debug.Log("Using direct NativeFS streaming at " + General.OutputFolder)
        }
    })

    Object.assign(self, {
        NativeFSActive: () => Config.UseNativeFS,
        NativeFSWriteChunk: (filename: string, offset: number, data: Uint8Array, truncate: boolean) => {
            const copy = new Uint8Array(data.byteLength)
            copy.set(data)
            return NativeFS("write", { name: filename, offset, data: copy, truncate }, [copy.buffer])
        },
        NativeFSClose: (filename: string) => NativeFS("close", { name: filename }),
        NativeFSRename: (oldName: string, newName: string) => NativeFS("rename", { oldName, newName }),
        NativeFSUnlink: (filename: string) => NativeFS("unlink", { name: filename }),
        NativeFSGetSize: (filename: string) => NativeFS<number>("size", { name: filename }),
        NativeFSStat: (filename: string) => NativeFS<[number, number] | null>("stat", { name: filename })
    })

    await pyodide.runPythonAsync(PythonScript)

    await Promise.race([
        nativeFSMountPromise,
        new Promise<void>(resolve => setTimeout(resolve, 5000))
    ])

    if (ffmpeg)
        await ffmpeg.terminate()
}