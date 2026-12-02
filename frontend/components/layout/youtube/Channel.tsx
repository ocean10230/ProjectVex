import { VideoCoordinator } from "frontend/manager/utilities/VideoData"

export default function Channel() {
    const channel = VideoCoordinator((state) => state.YoutubeData?.contents.twoColumnWatchNextResults.results.results.contents[1].videoSecondaryInfoRenderer)

    return (
        <div className="flex items-center justify-between p-3 rounded-xl bg-bg2 border border-border">
            <div className="flex items-center gap-2">
                <div className="overflow-hidden size-8 primary-element rounded-full">
                    {
                        channel && <img src={channel?.owner.videoOwnerRenderer.thumbnail.thumbnails.at(-1)?.url} referrerpolicy="no-referrer" />
                    }
                </div>

                <div className="flex flex-col">
                    <p className="text-sm font-medium leading-5 truncate">{channel?.owner.videoOwnerRenderer.title.runs.at(0)?.text}</p>
                    <p className="text-xs text-text/50 leading-3">
                        {channel?.owner.videoOwnerRenderer.subscriberCountText.simpleText}
                    </p>
                </div>
            </div>
        </div>
    )
}