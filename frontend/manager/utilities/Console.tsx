import { create } from "zustand"
import { IsDevelopment } from "hooks/utilities/Development"
import { MOCK_CONSOLE_STATE } from "components/static/Console"

export const ConsoleContext = create<ConsoleInterface>()((set) => ({
    ...(IsDevelopment()
        ? MOCK_CONSOLE_STATE
        : {
              logs: [],
              Processing: "",
              Progress: 0,
              Status: 0,
              Speed: "0 B/s",
              Size: "",
          }),
    Add: (log, params) => set((state) => ({ logs: [...state.logs.slice(-199), { text: log, params, time: Date.now() }] })),
    Clear: () => set({ logs: [] }),

    SetProgress: (data) => set((state) => ({ ...state, ...data })),
    ResetProgress: () => set({ Progress: 0, Status: 0, Speed: "0 B/s" }),
}))