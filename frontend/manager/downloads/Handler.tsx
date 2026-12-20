import { useEffect } from "preact/hooks"
import { Check } from "lucide-react"

import { VideoData } from "hooks/utilities/VideoData"
import { IsDevelopment } from "hooks/utilities/Development"
import PreferenceContext from "hooks/preferences/Youtube"
import { Messages } from "src/Config"

import Notify from "components/Notify"

export default function DownloadHandlers () {
    const Data = VideoData()
    const IsDev = IsDevelopment()
    const FFmpegLoadMode = PreferenceContext(state => state.FFmpegLoadMode)

    useEffect(() => void (IsDev && Data.setURL("https://www.youtube.com/watch?v=2c12kPi-v10")), [IsDev])
    useEffect(() => void (Data.pyodide_loaded && Notify("download.pythonRuntimeLoaded", Check)), [Data.pyodide_loaded])
    useEffect(() => void (FFmpegLoadMode === "on_load" && window.postMessage({ type: Messages.PreloadFFmpeg }, "*")), [FFmpegLoadMode])
}