declare interface CSSLayer {
    id: string;
    name: string;
    enabled: boolean;
    isBase?: boolean;
    css: string;
}

declare interface CustomCSSContext {
    layers: CSSLayer[];
    AddLayer: (name: string, css?: string) => string;
    RemoveLayer: (id: string) => void;
    ToggleLayer: (id: string, enabled?: boolean) => void;
    UpdateLayer: (id: string, patch: Partial<Pick<CSSLayer, "name" | "css">>) => void;
    MoveLayer: (id: string, direction: "up" | "down") => void;
    ReorderLayer: (fromIndex: number, toIndex: number) => void;
}
