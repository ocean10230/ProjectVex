interface BridgeBase {
    Files: {
        Blobs: Map<string, Blob>
        URL: Map<string, Set<string>>
    }

    keyOf: (name: string) => string
}

interface FileReference {
    Blob: Blob
    Name: string
}

export const BridgeBase: BridgeBase = {
    Files: {
        Blobs: new Map(),
        URL: new Map()
    },

    keyOf: (name: string) => {
        const idx = name.lastIndexOf("/")
        return idx >= 0 ? name.slice(idx + 1) : name
    }
}

const revokeURLs = (key: string) => {
    const urls = BridgeBase.Files.URL.get(key)
    if (!urls) return
    for (const u of urls) URL.revokeObjectURL(u)
    BridgeBase.Files.URL.delete(key)
}

export const MEMFS = {
    Unlink: (name: string) => {
        const key = BridgeBase.keyOf(name)
        revokeURLs(key)
        BridgeBase.Files.Blobs.delete(key)
    },

    Has: (name: string) => {
        const key = BridgeBase.keyOf(name)
        return BridgeBase.Files.Blobs.has(key)
    },

    Set: (file: FileReference) => {
        const key = BridgeBase.keyOf(file.Name)
        const existing = BridgeBase.Files.Blobs.get(key)
        if (existing && existing !== file.Blob) {
            revokeURLs(key)
        }
        BridgeBase.Files.Blobs.set(key, file.Blob)
    },

    Get: (name: string): Blob => {
        const key = BridgeBase.keyOf(name)
        const blob = BridgeBase.Files.Blobs.get(key)
        if (!blob) throw new Error(`No ffmpeg output named ${key}`)
        return blob
    },

    URL: (name: string): string => {
        const key = BridgeBase.keyOf(name)
        const url = URL.createObjectURL(MEMFS.Get(key))
        let set = BridgeBase.Files.URL.get(key)
        if (!set) BridgeBase.Files.URL.set(key, (set = new Set()))
        set.add(url)
        return url
    },

    Rename: (src: string, dst: string) => {
        const from = BridgeBase.keyOf(src)
        const to = BridgeBase.keyOf(dst)
        if (from === to) return
        const blob = BridgeBase.Files.Blobs.get(from)
        if (!blob) {
            // a non-blob file overwrote dst, so any old blob there is stale
            MEMFS.Unlink(to)
            return
        }
        revokeURLs(from)
        revokeURLs(to)
        BridgeBase.Files.Blobs.delete(from)
        BridgeBase.Files.Blobs.set(to, blob)
    },

    Release: (name: string) => {
        MEMFS.Unlink(name)
    },

    Clear: () => {
        for (const name of [...BridgeBase.Files.URL.keys()]) MEMFS.Unlink(name)
        BridgeBase.Files.Blobs.clear()
    }
}