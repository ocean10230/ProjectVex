import { useEffect } from "preact/hooks"
import { Check } from "lucide-react"

import { VideoData } from "hooks/utilities/VideoData"
import { IsDevelopment } from "hooks/utilities/Development"

import Notify from "components/Notify"


export default function DownloadHandlers () {
    const Data = VideoData()
    const IsDev = IsDevelopment()

    useEffect(() => {
        if (IsDev) Data.setURL("https://www.youtube.com/watch?v=2c12kPi-v10")
    }, [IsDev])

    useEffect(() => {
        if (Data.pyodide_loaded) Notify("Loaded Python runtime", Check)
    }, [Data.pyodide_loaded])
}