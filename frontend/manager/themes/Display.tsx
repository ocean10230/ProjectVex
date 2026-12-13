import { extensionStorage } from "functions/Storage"
import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"

const ThemeContext = create<ThemeContext>()(
    persist(
        (set) => ({
            Color: "red",
            Theme: "dark",
            Compacted: false,
            Scale: "normal",
            Position: "tr",
            Font: "",
            Tracking: 0,
            Leading: 0,
            UseMonaco: false,
            SetColor: (Color) => set({ Color }),
            SetTheme: (Theme) => set({ Theme }),
            SetCompacted: (Compacted) => set({ Compacted }),
            SetScale: (Scale) => set({ Scale }),
            SetPosition: (Position) => set({ Position }),
            SetFont: (Font) => set({ Font }),
            SetTracking: (Tracking) => set({ Tracking }),
            SetLeading: (Leading) => set({ Leading }),
            SetUseMonaco: (UseMonaco) => set({ UseMonaco }),
            }),
        {
            name: "vex-theme",
            storage: createJSONStorage(() => extensionStorage),
        }
    )
)

export default ThemeContext