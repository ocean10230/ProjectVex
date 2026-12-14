import { useTranslation } from "react-i18next"
import { FormatDuration } from "functions/Format"

export default function VideoPreviewCard({ video }: VideoDisplayProps) {
    const { t } = useTranslation()
    return (
        <div className="video-preview">
            <div className="thumbnail">
                <div className="image">
                    {
                        video?.snippet.thumbnails && <img 
                            src={video?.snippet.thumbnails.high.url} 
                            alt={video?.snippet.title || "Video thumbnail"} 
                            className="object-cover w-full h-full"
                        />
                    }
                </div>

                
                <div className="duration">
                    {FormatDuration(video?.contentDetails.duration)}
                </div>
            </div>

            <div className="metadata">
                <div className="wrapper">
                    <p
                        className={
                            (!video?.snippet.title && "loading")
                            + " title"
                        }
                    >
                        {video?.snippet.title || t("main.loading")}
                    </p>
                    
                    {(!video?.snippet.title || video?.snippet.description?.trim()) && (
                        <p className={
                            "desc "
                            + (!video?.snippet.description && "loading")
                        }>
                            {video?.snippet.description || t("main.description")}
                        </p>
                    )}
                </div>
            </div>
        </div>
    )
}