import { extensionStorage } from "functions/Storage"
import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"

export const BASE_LAYER_ID = "base-index-css"

const DEFAULT_BASE_LAYER: CSSLayer = {
    id: BASE_LAYER_ID,
    name: "index.css",
    enabled: true,
    isBase: true,
    css: "",
}

function createLayerId(): string {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
        return `css-${crypto.randomUUID()}`
    }
    return `css-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

function ensureBaseLayer(layers: CSSLayer[] | undefined): CSSLayer[] {
    if (!Array.isArray(layers) || layers.length === 0) {
        return [{ ...DEFAULT_BASE_LAYER }]
    }

    let foundBase = false
    const normalized: CSSLayer[] = []

    for (const layer of layers) {
        if (!layer || typeof layer.id !== "string") continue
        if (layer.id === BASE_LAYER_ID || layer.isBase) {
            if (foundBase) continue
            foundBase = true
            normalized.push({
                id: BASE_LAYER_ID,
                name: "index.css",
                enabled: typeof layer.enabled === "boolean" ? layer.enabled : true,
                isBase: true,
                css: "",
            })
        } else {
            normalized.push({
                id: layer.id,
                name: typeof layer.name === "string" && layer.name.trim() ? layer.name : "custom.css",
                enabled: typeof layer.enabled === "boolean" ? layer.enabled : true,
                isBase: false,
                css: typeof layer.css === "string" ? layer.css : "",
            })
        }
    }

    if (!foundBase) {
        normalized.unshift({ ...DEFAULT_BASE_LAYER })
    }

    return normalized
}

const CustomCSSContext = create<CustomCSSContext>()(
    persist(
        (set) => ({
            layers: [{ ...DEFAULT_BASE_LAYER }],

            AddLayer: (name, css = "") => {
                const id = createLayerId()
                const cleanName = name.trim() || "custom.css"
                set((state) => ({
                    layers: [
                        ...state.layers,
                        { id, name: cleanName, enabled: true, isBase: false, css },
                    ],
                }))
                return id
            },

            RemoveLayer: (id) =>
                set((state) => ({
                    layers: state.layers.filter((l) => l.id !== id || l.isBase),
                })),

            ToggleLayer: (id, enabled) =>
                set((state) => ({
                    layers: state.layers.map((l) =>
                        l.id === id ? { ...l, enabled: enabled ?? !l.enabled } : l
                    ),
                })),

            UpdateLayer: (id, patch) =>
                set((state) => ({
                    layers: state.layers.map((l) => {
                        if (l.id !== id || l.isBase) return l
                        return {
                            ...l,
                            ...(patch.name !== undefined ? { name: patch.name } : {}),
                            ...(patch.css !== undefined ? { css: patch.css } : {}),
                        }
                    }),
                })),

            MoveLayer: (id, direction) =>
                set((state) => {
                    const index = state.layers.findIndex((l) => l.id === id)
                    if (index === -1) return state
                    const target = direction === "up" ? index - 1 : index + 1
                    if (target < 0 || target >= state.layers.length) return state

                    const next = [...state.layers]
                    const [item] = next.splice(index, 1)
                    next.splice(target, 0, item)
                    return { layers: next }
                }),

            ReorderLayer: (fromIndex, toIndex) =>
                set((state) => {
                    if (
                        fromIndex === toIndex ||
                        fromIndex < 0 ||
                        toIndex < 0 ||
                        fromIndex >= state.layers.length ||
                        toIndex >= state.layers.length
                    ) {
                        return state
                    }
                    const next = [...state.layers]
                    const [item] = next.splice(fromIndex, 1)
                    next.splice(toIndex, 0, item)
                    return { layers: next }
                }),
        }),
        {
            name: "vex-custom-css",
            storage: createJSONStorage(() => extensionStorage),
            merge: (persisted, current) => {
                const p = persisted as Partial<CustomCSSContext> | undefined
                return {
                    ...current,
                    layers: ensureBaseLayer(p?.layers),
                }
            },
        }
    )
)

export default CustomCSSContext
