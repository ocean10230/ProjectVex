import { FormatDuration } from "functions/Format"

export default function VideoPreviewCard({ video }: VideoDisplayProps) {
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
                            (!video?.snippet.title && "primary-element text-transparent")
                            + " rounded-t-lg font-medium w-full truncate"
                        }
                    >
                        {video?.snippet.title || "Loading..."}
                    </p>
                    
                    {(!video?.snippet.title || video?.snippet.description?.trim()) && (
                        <p className={
                            "whitespace-pre wrap-break-word w-full text-xs rounded-b-lg line-clamp-2 "
                            + (video?.snippet.description ? "text-muted" : "primary-element text-transparent")
                        }>
                            {video?.snippet.description || "Description"}
                        </p>
                    )}
                </div>
            </div>
        </div>
    )
}