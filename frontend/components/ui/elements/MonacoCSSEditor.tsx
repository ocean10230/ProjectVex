import { useEffect, useRef } from "preact/hooks"
import * as monaco from "monaco-editor/esm/vs/editor/editor.api"
import "monaco-editor/esm/vs/basic-languages/css/css.contribution"
import "monaco-editor/esm/vs/language/css/monaco.contribution"
import EditorWorker from "monaco-editor/esm/vs/editor/editor.worker?worker"
import CssWorker from "monaco-editor/esm/vs/language/css/css.worker?worker"
import ThemeContext from "hooks/themes/Display"

let monacoEnvInitialized = false

function ensureMonacoEnvironment() {
    if (monacoEnvInitialized) return
    monacoEnvInitialized = true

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
}: {
    value: string
    onChange: (value: string) => void
}) {
    const containerRef = useRef<HTMLDivElement>(null)
    const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null)
    const onChangeRef = useRef(onChange)
    onChangeRef.current = onChange

    const theme = ThemeContext((s) => s.Theme)

    useEffect(() => {
        ensureMonacoEnvironment()
        const el = containerRef.current
        if (!el) return

        const editor = monaco.editor.create(el, {
            value,
            language: "css",
            theme: theme === "light" ? "vs" : "vs-dark",
            minimap: { enabled: false },
            fontSize: 12,
            lineHeight: 18,
            tabSize: 2,
            insertSpaces: true,
            wordWrap: "on",
            scrollBeyondLastLine: false,
            automaticLayout: true,
            lineNumbersMinChars: 3,
            folding: false,
            overviewRulerLanes: 0,
            padding: { top: 6, bottom: 6 },
        })

        editorRef.current = editor

        const sub = editor.onDidChangeModelContent(() => {
            onChangeRef.current(editor.getValue())
        })

        return () => {
            sub.dispose()
            editor.dispose()
            editorRef.current = null
        }
    }, [])

    useEffect(() => {
        monaco.editor.setTheme(theme === "light" ? "vs" : "vs-dark")
    }, [theme])

    useEffect(() => {
        const editor = editorRef.current
        if (!editor) return
        if (editor.getValue() !== value) {
            editor.setValue(value)
        }
    }, [value])

    return (
        <div
            ref={containerRef}
            className="w-full h-44 rounded-lg border border-border overflow-hidden bg-s2"
        />
    )
}
