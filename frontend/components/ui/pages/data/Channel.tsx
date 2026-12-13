export default function Channel({
    channel
}: ChannelDisplayProps) {
    return (
        <div className="channel">
            <div className="wrapper">
                <div className="avatar">
                    {
                        channel && <img src={channel?.snippet.thumbnails.high.url} referrerpolicy="no-referrer" />
                    }
                </div>

                <div className="metadata">
                    <p className="title">{channel?.snippet.customUrl}</p>
                    <p className="sub">
                        {
                            new Intl.NumberFormat('en-US', {
                                notation: 'compact',
                                compactDisplay: 'short',
                                maximumFractionDigits: 0
                            }).format(channel?.statistics.subscriberCount || 0)
                        } subscribers
                    </p>
                </div>
            </div>
        </div>
    )
}