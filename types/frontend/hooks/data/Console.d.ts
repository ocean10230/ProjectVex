declare interface ConsoleLogEntry {
    text: string
    params?: Record<string, string | number>
    time: number
}

declare interface ConsoleInterface {
    logs: ConsoleLogEntry[]
    Add: (text: string, params?: Record<string, string | number>) => void
    Clear: () => void

    Processing: string
    Progress: number
    Status: number
    Speed: string
    Size: string

    SetProgress: (data: Partial<Pick<ConsoleInterface, "Size" | "Processing" | "Progress" | "Status" | "Speed">>) => void
    ResetProgress: () => void
}