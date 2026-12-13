import { useState, useMemo } from 'react'
import { Clock, Trash2 } from 'lucide-react'
import { UseHistory } from 'hooks/downloads/History'
import Dropdown from 'components/ui/elements/Dropdown'
import { TimeAgo } from 'functions/Format'
import { IsDevelopment } from 'frontend/manager/utilities/Development'

export function DownloadHistory() {
    const isDev = IsDevelopment()
    
    const [sortOrder, setSortOrder] = useState("Newest")
    const { history, clear, remove } = UseHistory()

    const sortedHistory = useMemo(() => {
        const list = [...history]
        if (sortOrder === "Oldest") return list.sort((a, b) => a.timestamp - b.timestamp)
        if (sortOrder === "Newest") return list.sort((a, b) => b.timestamp - a.timestamp)
        return list
    }, [history, sortOrder])

    return (
        <div className="history">
            <div className="header">
                <p className="font-semibold text-sm text-foreground">Download History</p>
                <Dropdown
                    value={sortOrder}
                    options={["Oldest", "Newest"]}
                    onChange={(val: string) => setSortOrder(val)}
                />
            </div>

            {/* History List - Scrollable */}
            <div className="list">
                {sortedHistory.length === 0 ? (
                    <div className="central">
                        <Clock className="icon" />
                        <p>No download history yet</p>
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
                                title="Remove"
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
                    <span className="text-[11px] text-muted">{history.length} items total</span>

                    <button 
                        onClick={clear}
                    >
                        Clear History
                    </button>
                </div>
            )}
        </div>
    )
}