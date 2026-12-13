import { AudioLines, Image, Video } from "lucide-react"

export function FileTypeSwitch({ type, onChange }: FileTypeSwitchProps) {
    return (
        <div className="type-switch">
            <button 
                className={(type === "video" ? "selected" : "unselected") + " rounded-l-md transition-colors duration-200 cursor-pointer"}
                onClick={() => onChange('video')}
            >
                <Video className="size-4 shrink-0" />
            </button>

            <button 
                className={(type === "audio" ? "selected" : "unselected") + " transition-colors duration-200 cursor-pointer"}
                onClick={() => onChange('audio')}
            >
                <AudioLines className="size-4 shrink-0" />
            </button>

            <button 
                className={(type === "thumbnail" ? "selected" : "unselected") + " rounded-r-md transition-colors duration-200 cursor-pointer"}
                onClick={() => onChange('thumbnail')}
            >
                <Image className="size-4 shrink-0" />
            </button>
        </div>
    )
}