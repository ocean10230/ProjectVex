import { create } from "zustand"
import { persist, createJSONStorage, type StateStorage } from "zustand/middleware"
import { IsDevelopment } from "hooks/utilities/Development"
import { MOCK_HISTORY } from "components/static/History"

const chromeLocalStorage: StateStorage = {
    getItem: async (name) => {
        const res = await chrome.storage.local.get(name)
        return (res[name] as string) ?? null
    },
    setItem: async (name, value) => {
        await chrome.storage.local.set({ [name]: value })
    },
    removeItem: async (name) => {
        await chrome.storage.local.remove(name)
    },
}

export const UseHistory = create<HistoryStore>()(
    persist(
        (set) => ({
            history: IsDevelopment() ? MOCK_HISTORY : [],
            add: (item) => {
                const { id, title, quality, size, timestamp, thumbnail } = item
                set((state) => ({
                    history: [
                        { id, title, quality, size, timestamp, thumbnail },
                        ...state.history.slice(0, 19),
                    ],
                }))
            },
            remove: (id) =>
                set((state) => ({
                    history: state.history.filter((entry) => entry.id !== id),
                })),
            clear: () => set({ history: [] }),
        }),
        {
            name: "vex-history",
            storage: createJSONStorage(() => chromeLocalStorage),
        }
    )
)