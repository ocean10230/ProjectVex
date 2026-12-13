import { useEffect, useRef } from "preact/hooks"
import * as monaco from "monaco-editor/editor/editor.api"
import EditorWorker from "monaco-editor/editor/editor.worker?worker"
import CssWorker from "monaco-editor/language/css/css.worker?worker"
import ThemeContext from "hooks/themes/Display"
import { registerSyntaxHighlighting } from "hooks/themes/TailwindMonaco"

let initialized = false

const ensureEnv = () => {
    if (initialized) return
    initialized = true

    ;(self as unknown as { MonacoEnvironment?: monaco.Environment }).MonacoEnvironment = {
        getWorker(_moduleId: string, label: string) {
            if (label === "css" || label === "scss" || label === "less") {
                return new CssWorker()
            }
            return new EditorWorker()
        },
    }
}

export default function MonacoCSSEditor({
    value,
    onChange,
}: MonacoCSSEditorProps) {
    const containerRef = useRef<HTMLDivElement>(null)
    const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null)
    const onChangeRef = useRef(onChange)
    onChangeRef.current = onChange

    const theme = ThemeContext((s) => s.Theme)

    useEffect(() => {
        ensureEnv()
        registerSyntaxHighlighting()

        const el = containerRef.current
        if (!el) return

        const editor = monaco.editor.create(el, {
            value,
            language: "tailwindcss",
            theme: theme === "light" ? "vs" : "vs-dark",
            minimap: { enabled: false },
            fontSize: 12,
            lineHeight: 18,
            tabSize: 2,
            insertSpaces: true,
            wordWrap: "on",
            scrollBeyondLastLine: false,
            automaticLayout: true,
            lineNumbers: "off",
            glyphMargin: false,
            lineDecorationsWidth: 8,
            lineNumbersMinChars: 0,
            folding: false,
            overviewRulerLanes: 0,
            padding: { top: 6, bottom: 6 },
        })

        editorRef.current = editor

        const sub = editor.onDidChangeModelContent(() => onChangeRef.current(editor.getValue()))

        return () => {
            sub.dispose()
            editor.dispose()
            editorRef.current = null
        }
    }, [])

    useEffect(() => monaco.editor.setTheme(theme === "light" ? "vs" : "vs-dark"), [theme])

    useEffect(() => {
        const editor = editorRef.current
        if (!editor) return
        if (editor.getValue() !== value) editor.setValue(value)
    }, [value])

    return <div
        ref={containerRef}
        className="w-full h-44 rounded-lg border border-border overflow-hidden bg-s2"
    />
}
