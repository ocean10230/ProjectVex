chrome.action?.onClicked.addListener((tab) => {
    if (!tab.id) return

    chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: (fileUrl) => {
            setTimeout(() => import(fileUrl), 0)
        },

        args: [chrome.runtime.getURL("/scripts/script.js")],
        world: "ISOLATED",
    })
})