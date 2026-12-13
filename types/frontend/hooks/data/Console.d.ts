declare interface ConsoleInterface {
    logs: Array<{ text: string, time: number }>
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