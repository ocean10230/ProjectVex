import { useRef, useState } from "preact/hooks"
import {
    Check,
    GripVertical,
    Pencil,
    Plus,
    Trash2,
    Upload,
} from "lucide-react"
import CustomCSSContext from "hooks/themes/CustomCSS"
import { ModalContext } from "hooks/utilities/Modal"
import Notify from "components/Notify"
import Switch from "components/ui/elements/Switch"

interface CSSDraft {
    name: string
    css: string
    enabled: boolean
}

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
}: {
    name: string;
    css: string;
    enabled: boolean;
    onNameChange: (name: string) => void;
    onCssChange: (css: string) => void;
    onEnabledChange: (enabled: boolean) => void;
}) {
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

            <textarea
                value={css}
                spellcheck={false}
                onKeyDown={handleKeyDown}
                onInput={(e) => onCssChange((e.currentTarget as HTMLTextAreaElement).value)}
                placeholder="/* Write your custom CSS here... */"
                className="textarea h-40"
            />

            <p className="css-editor-meta">
                {css.split("\n").length} lines · {css.length} chars
            </p>
        </div>
    )
}

function CreateCSSEditorBody({
    initialDraft,
    draftRef,
}: {
    initialDraft: CSSDraft;
    draftRef: { current: CSSDraft };
}) {
    const [draft, setDraft] = useState<CSSDraft>(initialDraft)

    const updateDraft = (patch: Partial<CSSDraft>) => {
        setDraft((prev) => {
            const next = { ...prev, ...patch }
            draftRef.current = next
            return next
        })
    }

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

function EditCSSEditorBody({ layerId }: { layerId: string }) {
    const layer = CustomCSSContext((s) => s.layers.find((l) => l.id === layerId && !l.isBase))
    const UpdateLayer = CustomCSSContext((s) => s.UpdateLayer)
    const ToggleLayer = CustomCSSContext((s) => s.ToggleLayer)

    if (!layer) return null

    return (
        <CSSEditorFields
            name={layer.name}
            css={layer.css}
            enabled={layer.enabled}
            onNameChange={(name) => UpdateLayer(layer.id, { name })}
            onCssChange={(css) => UpdateLayer(layer.id, { css })}
            onEnabledChange={(enabled) => ToggleLayer(layer.id, enabled)}
        />
    )
}

function openCreateModal(initialName: string) {
    const initialDraft: CSSDraft = {
        name: initialName,
        css: "/* Custom CSS */\n",
        enabled: true,
    }
    const draftRef: { current: CSSDraft } = { current: { ...initialDraft } }

    const modal = ModalContext.getState()
    modal.SetContent({
        Title: "Create custom theme",
        CloseButton: true,
        Content: <CreateCSSEditorBody initialDraft={initialDraft} draftRef={draftRef} />,
        Actions: [
            <button
                key="cancel"
                type="button"
                onClick={() => ModalContext.getState().SetDisplay(false)}
                className="px-2.5 py-1 text-xs"
            >
                <span>Cancel</span>
            </button>,
            <button
                key="done"
                type="button"
                onClick={() => {
                    const { name, css, enabled } = draftRef.current
                    const store = CustomCSSContext.getState()
                    const id = store.AddLayer(name, css)
                    if (!enabled) store.ToggleLayer(id, false)
                    ModalContext.getState().SetDisplay(false)
                }}
                className="accent px-2.5 py-1 text-xs"
            >
                <Check className="size-3.5" />
                <span>Done</span>
            </button>,
        ],
    })
    modal.SetDisplay(true, true)
}

function openEditModal(layerId: string) {
    const modal = ModalContext.getState()
    modal.SetContent({
        Title: "Edit custom theme",
        CloseButton: true,
        Content: <EditCSSEditorBody layerId={layerId} />,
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
                <span>Delete</span>
            </button>,
            <button
                key="done"
                type="button"
                onClick={() => ModalContext.getState().SetDisplay(false)}
                className="accent px-2.5 py-1 text-xs"
            >
                <Check className="size-3.5" />
                <span>Done</span>
            </button>,
        ],
    })
    modal.SetDisplay(true, true)
}

export default function CustomCSSSection() {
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
        for (const file of Array.from(files)) {
            const css = await file.text()
            AddLayer(file.name || getFileName(layers), css)
            imported++
        }

        if (imported > 0)
            Notify(`Imported ${imported} CSS ${imported === 1 ? "file" : "files"}`, Check)
    }

    return (
        <div className="css-section">
            <div className="css-header">
                <div className="flex flex-col leading-3.5">
                    <p className="text-sm font-medium">Custom stylings</p>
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
                        title="Import .css file(s)"
                        className="px-2 py-1 text-xs"
                    >
                        <Upload className="size-3.5" />
                        <span>Import</span>
                    </button>

                    <button
                        type="button"
                        onClick={handleNew}
                        title="Create new CSS layer"
                        className="accent px-2 py-1 text-xs"
                    >
                        <Plus className="size-3.5" />
                        <span>New</span>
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
                                title="Drag to reorder"
                            >
                                <GripVertical className="size-3.5" />
                            </span>

                            <div className="flex-1 min-w-0 flex items-center gap-1.5">
                                <span className="css-layer-name" title={layer.name}>
                                    {layer.name}
                                </span>
                                {layer.isBase && (
                                    <span className="css-layer-badge">
                                        Base
                                    </span>
                                )}
                            </div>

                            <div className="css-layer-actions">
                                {!layer.isBase && (
                                    <>
                                        <button
                                            type="button"
                                            onClick={() => openEditModal(layer.id)}
                                            title="Edit CSS"
                                            className="icon-btn p-1"
                                        >
                                            <Pencil className="size-3.5" />
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => RemoveLayer(layer.id)}
                                            title="Delete layer"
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
