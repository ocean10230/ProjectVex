declare type ColorType = "red" | "orange" | "yellow" | "green" | "blue" | "indigo" | "violet" | "pink"
declare type ThemeType = "dark" | "light"
declare type ScaleType = "small" | "normal" | "large"
declare type Position = "t" | "b" | "l" | "r" | "tl" | "tr" | "bl" | "br" | "c"

declare interface BaseContext {
    Color: ColorType;
    Theme: ThemeType;
    Compacted: boolean;
    Scale: ScaleType;
    Position: Position;
    Font: string;
    Tracking: number;
    Leading: number;
    UseMonaco: boolean;
}

declare interface ThemeContext extends BaseContext {
    SetColor: (Color: ColorType) => void;
    SetTheme: (Theme: ThemeType) => void;
    SetCompacted: (Compacted: boolean) => void;
    SetScale: (Scale: ScaleType) => void;
    SetPosition: (Position: Position) => void;
    SetFont: (Font: string) => void;
    SetTracking: (Tracking: number) => void;
    SetLeading: (Leading: number) => void;
    SetUseMonaco: (UseMonaco: boolean) => void;
}