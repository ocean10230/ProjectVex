import { create } from "zustand"

export const ConsoleContext = create<ConsoleInterface>()((set) => ({
    logs: [],
    Add: (log) => set((state) => ({ logs: [...state.logs.slice(-199), { text: log, time: Date.now() }] })),
    Clear: () => set({ logs: [] }),

    Processing: "",
    Progress: 0,
    Status: 0,
    Speed: "0 B/s",
    Size: "",

    SetProgress: (data) => set((state) => ({ ...state, ...data })),
    ResetProgress: () => set({ Progress: 0, Status: 0, Speed: "0 B/s" }),
}))