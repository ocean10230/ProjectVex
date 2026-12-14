import { useTranslation } from "react-i18next"

export default function Channel({
    channel
}: ChannelDisplayProps) {
    const { t, i18n } = useTranslation()

    const formattedCount = new Intl.NumberFormat(i18n.language || "en-US", {
        notation: 'compact',
        compactDisplay: 'short',
        maximumFractionDigits: 0
    }).format(channel?.statistics.subscriberCount || 0)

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
                        {t("main.subscribers", { count: formattedCount })}
                    </p>
                </div>
            </div>
        </div>
    )
}