import { VideoCoordinator } from "frontend/manager/utilities/VideoData"
import { FormatDuration } from "functions/Format"

export default function VideoPreviewCard() {
    const VideoData = VideoCoordinator((state) => state.YoutubeData?.contents.twoColumnWatchNextResults.results.results.contents[0].videoPrimaryInfoRenderer)
    const ExtendedMetadata = VideoCoordinator((state) => state.YoutubeData?.contents.twoColumnWatchNextResults.results.results.contents[1].videoSecondaryInfoRenderer)
    const Thumbnail = VideoCoordinator((state) => state.Thumbnails)

    return (
        <div className="flex flex-col gap-2 p-3 rounded-xl bg-bg2 border border-border w-full min-w-0">
            <div className="w-full flex items-center gap-2 primary-element p-0 relative rounded-xl overflow-hidden">
                <div className="w-full aspect-video rounded-lg overflow-hidden relative">
                    {
                        VideoData?.title && <img 
                            src={Thumbnail} 
                            alt={VideoData?.title.runs.at(-1)?.text || "Video thumbnail"} 
                            className="w-full h-full object-cover"
                        />
                    }
                </div>
            </div>

            <div className="flex flex-col gap-1 w-full min-w-0">
                <div className="flex flex-col items-center justify-between w-full min-w-0">
                    <p
                        className={
                            (!VideoData?.title && "primary-element text-transparent")
                            + " rounded-t-lg font-medium w-full truncate"
                        }
                    >
                        {VideoData?.title.runs[0]?.text || "Loading..."}
                    </p>
                    
                    <p className={
                        "whitespace-pre wrap-break-word w-full text-xs rounded-b-lg line-clamp-2 "
                        + (ExtendedMetadata?.attributedDescription.content ? "text-muted" : "primary-element text-transparent")
                    }>
                        {ExtendedMetadata?.attributedDescription?.content.split("\n").slice(0,2).join("\n") || "Description"}
                    </p>
                </div>
            </div>
        </div>
    )
}