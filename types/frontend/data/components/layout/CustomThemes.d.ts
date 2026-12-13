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

declare interface CreateCSSEditorBodyProps {
    initialDraft: CSSDraft
    draftRef: { current: CSSDraft }
}

declare interface EditCSSEditorBodyProps {
    layerId: string
}
