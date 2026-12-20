import { useEffect, useRef, useState } from "preact/hooks"
import { useTranslation } from "react-i18next"
import i18n from "frontend/i18n"
import {
    AlertTriangle,
    Check,
    GripVertical,
    Pencil,
    Plus,
    Trash2,
    Upload,
    X,
} from "lucide-react"
import CustomCSSContext from "hooks/themes/CustomCSS"
import ThemeContext from "hooks/themes/Display"
import { compileStylings } from "hooks/themes/TailwindCompile"
import { ModalContext } from "hooks/utilities/Modal"
import Notify from "components/Notify"
import Switch from "components/ui/elements/Switch"
import MonacoCSSEditor from "components/ui/elements/MonacoCSSEditor"

const getFileName = (layers: CSSLayer[]): string => {
    const existing = new Set(layers.map((l) => l.name.toLowerCase()))
    if (!existing.has("custom.css")) return "custom.css"
    let i = 2
    while (existing.has(`custom-${i}.css`)) i++
    return `custom-${i}.css`
}

function CSSEditorFields({
    name,
    css,
    enabled,
    onNameChange,
    onCssChange,
    onEnabledChange,
}: CSSEditorFieldsProps) {
    const { t } = useTranslation()
    const UseMonaco = ThemeContext((s) => s.UseMonaco)

    const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key !== "Tab") return
        e.preventDefault()

        const target = e.currentTarget as HTMLTextAreaElement
        const start = target.selectionStart
        const end = target.selectionEnd
        const nextValue = target.value.slice(0, start) + "  " + target.value.slice(end)

        onCssChange(nextValue)

        requestAnimationFrame(() => {
            target.selectionStart = target.selectionEnd = start + 2
        })
    }

    return (
        <div className="css-editor">
            <div className="flex items-center gap-1.5">
                <input
                    type="text"
                    value={name}
                    onInput={(e) => onNameChange((e.currentTarget as HTMLInputElement).value)}
                    placeholder="custom.css"
                    className="input flex-1 min-w-0"
                />
                <Switch Checked={enabled} OnChecked={onEnabledChange} />
            </div>

            {UseMonaco ? (
                <MonacoCSSEditor value={css} onChange={onCssChange} />
            ) : (
                <textarea
                    value={css}
                    spellcheck={false}
                    onKeyDown={handleKeyDown}
                    onInput={(e) => onCssChange((e.currentTarget as HTMLTextAreaElement).value)}
                    placeholder={t("settings.appearance.customThemes.placeholder")}
                    className="textarea h-40"
                />
            )}

            <p className="css-editor-meta">
                {t("settings.appearance.customThemes.meta", {
                    lines: css.split("\n").length,
                    chars: css.length,
                })}
            </p>
        </div>
    )
}

const NotifyProblems = (errors: string[], warnings: string[]) => {
    for (const err of errors) Notify(err, X)
    for (const warn of warnings) Notify(warn, AlertTriangle)
}

function CSSEditorModalBody({
    initialDraft,
    saveRef,
    onCommit,
}: {
    initialDraft: CSSDraft
    saveRef: { current: (() => Promise<void>) | null }
    onCommit: (draft: CSSDraft) => void
}) {
    const [draft, setDraft] = useState<CSSDraft>(initialDraft)

    const updateDraft = (patch: Partial<CSSDraft>) => {
        setDraft((prev) => ({ ...prev, ...patch }))
    }

    useEffect(() => {
        saveRef.current = async () => {
            const result = await compileStylings(draft.css)
            NotifyProblems(result.errors, result.warnings)
            if (result.errors.length > 0) return

            onCommit(draft)
            ModalContext.getState().SetDisplay(false)
        }
    }, [draft, onCommit, saveRef])

    return (
        <CSSEditorFields
            name={draft.name}
            css={draft.css}
            enabled={draft.enabled}
            onNameChange={(name) => updateDraft({ name })}
            onCssChange={(css) => updateDraft({ css })}
            onEnabledChange={(enabled) => updateDraft({ enabled })}
        />
    )
}

function CreateCSSEditorBody({ initialDraft, saveRef }: CreateCSSEditorBodyProps) {
    return <CSSEditorModalBody
        initialDraft={initialDraft}
        saveRef={saveRef}
        onCommit={({ name, css, enabled }) => {
            const store = CustomCSSContext.getState()
            const id = store.AddLayer(name, css)
            if (!enabled) store.ToggleLayer(id, false)
        }}
    />

}

function EditCSSEditorBody({ layerId, saveRef }: EditCSSEditorBodyProps) {
    const layer = CustomCSSContext((s) => s.layers.find((l) => l.id === layerId && !l.isBase))
    if (!layer) return null

    return (
        <CSSEditorModalBody
            initialDraft={{ name: layer.name, css: layer.css, enabled: layer.enabled }}
            saveRef={saveRef}
            onCommit={({ name, css, enabled }) => {
                const store = CustomCSSContext.getState()
                store.UpdateLayer(layer.id, { name, css })
                store.ToggleLayer(layer.id, enabled)
            }}
        />
    )
}

function openCreateModal(initialName: string) {
    const initialDraft: CSSDraft = {
        name: initialName,
        css: "/* Custom CSS */\n",
        enabled: true,
    }

    const saveRef: { current: (() => Promise<void>) | null } = { current: null }
    const modal = ModalContext.getState()

    modal.SetContent({
        Title: i18n.t("settings.appearance.customThemes.createTitle"),
        CloseButton: true,
        Content: <CreateCSSEditorBody initialDraft={initialDraft} saveRef={saveRef} />,
        Actions: [
            <button
                key="cancel"
                type="button"
                onClick={() => ModalContext.getState().SetDisplay(false)}
                className="px-2.5 py-1 text-xs"
            >
                <span>{i18n.t("common.cancel")}</span>
            </button>,
            <button
                key="done"
                type="button"
                onClick={() => void saveRef.current?.()}
                className="accent px-2.5 py-1 text-xs"
            >
                <Check className="size-3.5" />
                <span>{i18n.t("common.done")}</span>
            </button>,
        ],
    })
    modal.SetDisplay(true, true)
}

function openEditModal(layerId: string) {
    const saveRef: { current: (() => Promise<void>) | null } = { current: null }
    const modal = ModalContext.getState()
    
    modal.SetContent({
        Title: i18n.t("settings.appearance.customThemes.editTitle"),
        CloseButton: true,
        Content: <EditCSSEditorBody layerId={layerId} saveRef={saveRef} />,
        Actions: [
            <button
                key="delete"
                type="button"
                onClick={() => {
                    CustomCSSContext.getState().RemoveLayer(layerId)
                    ModalContext.getState().SetDisplay(false)
                }}
                className="danger-btn px-2 py-1 text-xs"
            >
                <Trash2 className="size-3.5" />
                <span>{i18n.t("common.delete")}</span>
            </button>,
            <button
                key="done"
                type="button"
                onClick={() => void saveRef.current?.()}
                className="accent px-2.5 py-1 text-xs"
            >
                <Check className="size-3.5" />
                <span>{i18n.t("common.done")}</span>
            </button>,
        ],
    })
    modal.SetDisplay(true, true)
}

export default function CustomCSSSection() {
    const { t } = useTranslation()
    const {
        layers,
        AddLayer,
        RemoveLayer,
        ToggleLayer,
        ReorderLayer,
    } = CustomCSSContext()

    const [dragIndex, setDragIndex] = useState<number | null>(null)
    const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)

    const handleNew = () => openCreateModal(getFileName(layers))
    
    const handleImportFiles = async (files: FileList | null) => {
        if (!files || files.length === 0) return

        let imported = 0
        const allErrors: string[] = []
        const allWarnings: string[] = []

        for (const file of Array.from(files)) {
            const name = file.name || getFileName(layers)
            const css = await file.text()
            const result = await compileStylings(css)

            allErrors.push(...result.errors.map((e) => `${name}: ${e}`))
            allWarnings.push(...result.warnings.map((w) => `${name}: ${w}`))

            if (result.errors.length === 0) {
                AddLayer(name, css)
                imported++
            }
        }

        if (imported > 0)
            Notify("settings.appearance.customThemes.importedNotify", Check, { count: imported })

        NotifyProblems(allErrors, allWarnings)
    }

    return (
        <div className="css-section">
            <div className="css-header">
                <div className="flex flex-col leading-3.5">
                    <p className="text-sm font-medium">{t("settings.appearance.customThemes.title")}</p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                    <input
                        ref={fileInputRef}
                        type="file" accept=".css,text/css" multiple
                        className="hidden"
                        onChange={(e) => {
                            const input = e.currentTarget as HTMLInputElement
                            void handleImportFiles(input.files)
                            input.value = ""
                        }}
                    />

                    <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        title={t("settings.appearance.customThemes.importTooltip")}
                        className="px-2 py-1 text-xs"
                    >
                        <Upload className="size-3.5" />
                        <span>{t("settings.appearance.customThemes.import")}</span>
                    </button>

                    <button
                        type="button"
                        onClick={handleNew}
                        title={t("settings.appearance.customThemes.newTooltip")}
                        className="accent px-2 py-1 text-xs"
                    >
                        <Plus className="size-3.5" />
                        <span>{t("settings.appearance.customThemes.new")}</span>
                    </button>
                </div>
            </div>

            <div className="css-list">
                {layers.map((layer, index) => {
                    const isDragTarget = dragOverIndex === index && dragIndex !== index

                    return (
                        <div
                            key={layer.id}
                            draggable
                            onDragStart={(e) => {
                                setDragIndex(index)
                                if (e.dataTransfer) {
                                    e.dataTransfer.effectAllowed = "move"
                                    e.dataTransfer.setData("text/plain", layer.id)
                                }
                            }}
                            onDragOver={(e) => {
                                e.preventDefault()
                                if (dragOverIndex !== index) setDragOverIndex(index)
                            }}
                            onDragLeave={() => {
                                if (dragOverIndex === index) setDragOverIndex(null)
                            }}
                            onDrop={(e) => {
                                e.preventDefault()
                                if (dragIndex !== null && dragIndex !== index) {
                                    ReorderLayer(dragIndex, index)
                                }
                                setDragIndex(null)
                                setDragOverIndex(null)
                            }}
                            onDragEnd={() => {
                                setDragIndex(null)
                                setDragOverIndex(null)
                            }}
                            className={[
                                "css-layer",
                                isDragTarget ? "css-layer-drop" : "",
                                !layer.enabled ? "css-layer-disabled" : "",
                            ].join(" ")}
                        >
                            <span
                                className="css-layer-handle"
                                title={t("settings.appearance.customThemes.dragToReorder")}
                            >
                                <GripVertical className="size-3.5" />
                            </span>

                            <div className="flex-1 min-w-0 flex items-center gap-1.5">
                                <span className="css-layer-name" title={layer.name}>
                                    {layer.name}
                                </span>
                                {layer.isBase && (
                                    <span className="css-layer-badge">
                                        {t("settings.appearance.customThemes.base")}
                                    </span>
                                )}
                            </div>

                            <div className="css-layer-actions">
                                {!layer.isBase && (
                                    <>
                                        <button
                                            type="button"
                                            onClick={() => openEditModal(layer.id)}
                                            title={t("settings.appearance.customThemes.editTooltip")}
                                            className="icon-btn p-1"
                                        >
                                            <Pencil className="size-3.5" />
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => RemoveLayer(layer.id)}
                                            title={t("settings.appearance.customThemes.deleteTooltip")}
                                            className="p-1 icon-btn danger-btn"
                                        >
                                            <Trash2 className="size-3.5" />
                                        </button>

                                        <Switch OnChecked={() => ToggleLayer(layer.id)} Checked={layer.enabled} />
                                    </>
                                )}

                                
                            </div>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}
