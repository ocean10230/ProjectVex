import { useEffect } from "preact/hooks"
import { Check } from "lucide-react"
import Notify from "components/Notify"
import { VideoCoordinator } from "frontend/manager/utilities/VideoData"

export default function DownloadHandlers () {
    const Data = VideoCoordinator()

    useEffect(() => {
        if (Data.PyodideLoaded) Notify("Loaded Python runtime", Check)
    }, [Data.PyodideLoaded])
}