import { AudioLines, Image, Video } from "lucide-react"

export function FileTypeSwitch({ type, onChange }: FileTypeSwitchProps) {
    return (
        <div className="type-switch">
            <button 
                className={(type === "video" ? "selected" : "unselected") + " rounded-l-md "}
                onClick={() => onChange('video')}
            >
                <Video className="size-4 shrink-0" />
            </button>

            <button 
                className={(type === "audio" ? "selected" : "unselected")}
                onClick={() => onChange('audio')}
            >
                <AudioLines className="size-4 shrink-0" />
            </button>

            <button 
                className={(type === "thumbnail" ? "selected" : "unselected") + " rounded-r-md"}
                onClick={() => onChange('thumbnail')}
            >
                <Image className="size-4 shrink-0" />
            </button>
        </div>
    )
}