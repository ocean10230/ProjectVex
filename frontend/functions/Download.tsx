import { useNavigate } from "react-router-dom"
import i18n from "src/i18n"

import PreferenceContext from "hooks/preferences/Youtube"
import { ModalContext } from "hooks/utilities/Modal"
import { General, Messages } from "src/Config"

import { GetAvailableMemory } from "functions/System"
import { FormatBytes } from "functions/Format"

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
        if (forceNativeFS) PreferenceContext.setState({ UseNativeFS: true })
        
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
                Title: i18n.t("modals.insufficientMemory.title"),
                Content: i18n.t("modals.insufficientMemory.content", {
                    size: FormatBytes(selected.size),
                    available: FormatBytes(mem.availableBytes),
                }),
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
                        {i18n.t("modals.insufficientMemory.useRamAnyway")}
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
                        {i18n.t("modals.insufficientMemory.pickFolder")}
                    </button>,
                ],
            })
            state.SetDisplay(true)
            return
        }
    }

    if (Confirmation) {
        state.SetContent({
            Content: i18n.t("modals.confirmation.content", {
                size: FormatBytes(selected.size),
                type: selected.type,
                extension: selected.extension,
            }),
            Title: i18n.t("modals.confirmation.title"),
            CloseButton: false,
            Actions: [
                <button
                    key="cancel-download"
                    type="button"
                    onClick={() => state.SetDisplay(false)}
                    className="px-3 py-1 text-xs rounded-md bg-s2 hover:bg-s1 cursor-pointer transition-colors duration-150"
                >
                    {i18n.t("common.cancel")}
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
                    {i18n.t("common.confirm")}
                </button>,
            ],
        })
        state.SetDisplay(true)
        return
    }

    await proceed(false)
}