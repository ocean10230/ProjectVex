import { extensionStorage } from "functions/Storage"
import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"

interface ColorContext extends BaseContext {
    SetColor: (Color: ColorType) => void;
    SetTheme: (Theme: ThemeType) => void;
    SetCompacted: (Compacted: boolean) => void;
    SetScale: (Scale: ScaleType) => void;
    SetPosition: (Position: Position) => void;
}

const ThemeContext = create<ColorContext>()(
    persist(
        (set) => ({
            Color: "red",
            Theme: "dark",
            Compacted: false,
            Scale: "normal",
            Position: "tr",
            SetColor: (Color) => set({ Color }),
            SetTheme: (Theme) => set({ Theme }),
            SetCompacted: (Compacted) => set({ Compacted }),
            SetScale: (Scale) => set({ Scale }),
            SetPosition: (Position) => set({ Position })
        }),
        {
            name: "vex-theme",
            storage: createJSONStorage(() => extensionStorage),
        }
    )
)

export default ThemeContext