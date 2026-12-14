import { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Clock, Trash2 } from 'lucide-react'
import { UseHistory } from 'hooks/downloads/History'
import Dropdown from 'components/ui/elements/Dropdown'
import { TimeAgo } from 'functions/Format'
import { IsDevelopment } from 'frontend/manager/utilities/Development'

export function DownloadHistory() {
    const { t } = useTranslation()
    const isDev = IsDevelopment()
    
    const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest")
    const { history, clear, remove } = UseHistory()

    const sortedHistory = useMemo(() => {
        const list = [...history]
        if (sortOrder === "oldest") return list.sort((a, b) => a.timestamp - b.timestamp)
        return list.sort((a, b) => b.timestamp - a.timestamp)
    }, [history, sortOrder])

    const newestLabel = t("history.newest")
    const oldestLabel = t("history.oldest")

    return (
        <div className="history">
            <div className="header">
                <p className="font-semibold text-sm text-foreground">{t("history.title")}</p>
                <Dropdown
                    value={sortOrder === "oldest" ? oldestLabel : newestLabel}
                    options={[oldestLabel, newestLabel]}
                    onChange={(val: string) => setSortOrder(val === oldestLabel ? "oldest" : "newest")}
                />
            </div>

            {/* History List - Scrollable */}
            <div className="list">
                {sortedHistory.length === 0 ? (
                    <div className="central">
                        <Clock className="icon" />
                        <p>{t("history.empty")}</p>
                    </div>
                ) : (
                    sortedHistory.map((item) => (
                        <div 
                            key={item.id} 
                            className="item"
                        >
                            <div className="content">
                                <div className="thumbnail">
                                    <img referrerpolicy="no-referrer" src={item.thumbnail} />
                                </div>

                                <div className="min-w-0">
                                    <p className="title">{item.title}</p>
                                    <p className="text-xs text-muted">{item.quality} • {item.size}</p>
                                    <p className="text-[11px] text-muted">{TimeAgo(item.timestamp)}</p>
                                </div>
                            </div>

                            <button
                                onClick={() => !isDev && remove(item.id)}
                                className="delete"
                                title={t("common.remove")}
                            >
                                <Trash2 className="size-3.5" />
                            </button>
                        </div>
                    ))
                )}
            </div>

            {/* Footer / Clear All Action */}
            {history.length > 0 && (
                <div className="shrink-0 pt-2 border-t border-border flex justify-between items-center">
                    <span className="text-[11px] text-muted">{t("history.totalItems", { count: history.length })}</span>

                    <button 
                        onClick={clear}
                    >
                        {t("history.clearHistory")}
                    </button>
                </div>
            )}
        </div>
    )
}