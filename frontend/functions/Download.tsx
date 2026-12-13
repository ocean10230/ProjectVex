import PreferenceContext from "hooks/preferences/Youtube"
import { ModalContext } from "hooks/utilities/Modal"
import { General, Messages } from "src/Config"
import { GetAvailableMemory } from "./System"
import { FormatBytes } from "./Format"
import { useNavigate } from "react-router-dom"

const pickOutputDirectory = () => {
    const useNativeFS = PreferenceContext.getState().UseNativeFS
    if (General.ShowLogs.Systems) console.log('[System] Using Native Filesystem:', useNativeFS)

    window.postMessage(
        useNativeFS
            ? { type: Messages.NativeFSSetting, requestPicker: true }
            : { type: Messages.NativeFSSetting, useNativeFS: false },
        "*"
    )
}

export const HandleDownload = async (
    qualities: BaseQuality[],
    selection: string,
    setLocation: ReturnType<typeof useNavigate>
) => {
    const selected = qualities.find(e => e.id === selection)
    if (!selected) return

    const { Confirmation, UseNativeFS } = PreferenceContext.getState()
    const state = ModalContext.getState()

    const proceed = async (forceNativeFS = false) => {
        if (forceNativeFS) {
            PreferenceContext.setState({ UseNativeFS: true })
        }
        await pickOutputDirectory()
        setLocation("/download")
    }

    if (!UseNativeFS) {
        const mem = await GetAvailableMemory()
        const estimatedPeak = selected.size * 1.5
        const lowMemory = mem.availableBytes - estimatedPeak < estimatedPeak * 1.5

        if (General.ShowLogs.Systems) console.log(
            "[System] Ram Capacity:", FormatBytes(mem.totalBytes), "-",
            "Avaiable:", FormatBytes(mem.availableBytes), "-",
            "Source:", mem.availableBytes + "\n",
            "[Download] Is enough for MEMFS:", !lowMemory
        )
        
        if (lowMemory) {
            state.SetContent({
                Title: "Insuficient memory",
                Content: `This ${FormatBytes(selected.size)} file will exceed your RAM capacity (${FormatBytes(mem.availableBytes)} free) and maybe force an error. Use NativeFS instead?`,
                CloseButton: false,
                Actions: [
                    <button
                        key="memfs-anyway"
                        type="button"
                        onClick={async () => {
                            state.SetDisplay(false)
                            await proceed(false)
                        }}
                        className="px-3 py-1 text-xs rounded-md bg-s2 hover:bg-s1 cursor-pointer transition-colors duration-150"
                    >
                        Use RAM Anyway
                    </button>,
                    <button
                        key="switch-nativefs"
                        type="button"
                        onClick={async () => {
                            state.SetDisplay(false)
                            await proceed(true)
                        }}
                        className="accent px-3 py-1 text-xs"
                    >
                        Pick Folder (Recommended)
                    </button>,
                ],
            })
            state.SetDisplay(true)
            return
        }
    }

    if (Confirmation) {
        state.SetContent({
            Content: `Are you sure that you will download ${FormatBytes(selected.size)} worth of ${selected.type} in ${selected.extension}?`,
            Title: "Confirmation",
            CloseButton: false,
            Actions: [
                <button
                    key="cancel-download"
                    type="button"
                    onClick={() => state.SetDisplay(false)}
                    className="px-3 py-1 text-xs rounded-md bg-s2 hover:bg-s1 cursor-pointer transition-colors duration-150"
                >
                    Cancel
                </button>,
                <button
                    key="confirm-download"
                    type="button"
                    onClick={async () => {
                        state.SetDisplay(false)
                        await proceed(false)
                    }}
                    className="accent px-3 py-1 text-xs"
                >
                    Confirm
                </button>,
            ],
        })
        state.SetDisplay(true)
        return
    }

    await proceed(false)
}