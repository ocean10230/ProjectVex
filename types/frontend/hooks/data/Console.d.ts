declare interface ConsoleLogEntry {
    text: string
    time: number
}

declare interface ConsoleInterface {
    logs: ConsoleLogEntry[]
    Add: (text: string) => void
    Clear: () => void

    Processing: string
    Progress: number
    Status: number
    Speed: string
    Size: string

    SetProgress: (data: Partial<Pick<ConsoleInterface, "Size" | "Processing" | "Progress" | "Status" | "Speed">>) => void
    ResetProgress: () => void
}