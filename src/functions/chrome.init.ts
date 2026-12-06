import { Messages } from "src/Config"

chrome.action?.onClicked.addListener((tab) => {
    if (!tab.id) return

    chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: (fileUrl) => {
            setTimeout(() => import(fileUrl), 0)
        },

        args: [chrome.runtime.getURL("/scripts/script.js")],
        world: "ISOLATED"
    })
})

chrome.runtime?.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type === Messages.GetNativeFSSetting) {
        chrome.storage.local.get("vex-settings").then((result) => {
            try {
                const raw = result["vex-settings"]
                const parsed = typeof raw === "string" ? JSON.parse(raw) : raw
                sendResponse({ useNativeFS: Boolean(parsed?.state?.UseNativeFS) })
            } catch {
                sendResponse({ useNativeFS: false })
            }
        }).catch(() => sendResponse({ useNativeFS: false }))

        return true
    }
})