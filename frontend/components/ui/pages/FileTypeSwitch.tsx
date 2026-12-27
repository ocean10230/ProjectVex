import { AudioLines, Image, Video } from "lucide-react"

export function FileTypeSwitch({ type, onChange }: FileTypeSwitchProps) {
    return (
        <div className="type-switch">
            <button 
                className={(type === "video" ? "selected" : "unselected")}
                onClick={() => onChange('video')}
            >
                <Video className="icon" />
            </button>

            <button 
                className={(type === "audio" ? "selected" : "unselected")}
                onClick={() => onChange('audio')}
            >
                <AudioLines className="icon" />
            </button>

            <button 
                className={(type === "thumbnail" ? "selected" : "unselected")}
                onClick={() => onChange('thumbnail')}
            >
                <Image className="icon" />
            </button>
        </div>
    )
}