declare interface CSSDraft {
    name: string
    css: string
    enabled: boolean
}

declare interface CSSEditorFieldsProps {
    name: string
    css: string
    enabled: boolean
    onNameChange: (name: string) => void
    onCssChange: (css: string) => void
    onEnabledChange: (enabled: boolean) => void
}

declare interface TailwindCompileResult {
    css: string
    errors: string[]
    warnings: string[]
}

declare interface CreateCSSEditorBodyProps {
    initialDraft: CSSDraft
    saveRef: { current: (() => Promise<void>) | null }
}

declare interface EditCSSEditorBodyProps {
    layerId: string
    saveRef: { current: (() => Promise<void>) | null }
}
