import { General, Messages } from 'src/Config'
import { Debugger } from "src/downloader/helper/Debug"
import { DynamicPromise } from "src/downloader/utility/Promise"

let dlurl = DynamicPromise<string>()
let worker: Worker

let respond: MessagePort
let worker_port: MessagePort // YT-DLP Worker port
let proxy: MessagePort       // Fetch proxy port

const Debug = new Debugger("IFrame")

const ReceiveFromBackground = (event: MessageEvent<any>) => {
    const message = event.data
    if (General.ShowLogs.Messages)
        console.debug("Background->IFrame", message)
    
    switch (event.data.type) {
        case Messages.ProxyResult:
        case Messages.SandboxResult:
        case Messages.DownloadVideo:
        case Messages.PreloadFFmpeg:
        case Messages.NativeFSSetting:
        case Messages.NativeFSResponse:
            worker_port.postMessage(message)
            break
        case Messages.VideoURL:
            dlurl.Resolve(message.dlurl)
            break
        case Messages.StopDownload:
            worker.terminate()
            respond.postMessage({ type: Messages.ClosePopup })
            break
    }
}

const ReceiveFromWorker = (event: MessageEvent<any>) => {
    let message = event.data
    if (General.ShowLogs.Messages)
        console.log("Worker->IFrame", message)

    switch (message.type) {
        case Messages.Console:
        case Messages.Sandbox:
        case Messages.RuntimeInitialization:
        case Messages.PushVideoQuality:
        case Messages.PushAudioQuality:
            respond.postMessage(message)
            break
        case Messages.RequestProxiedFetch:
            proxy.postMessage(message)
            break
        case Messages.NativeFSRequest:
            respond.postMessage(message, message.data?.buffer ? [message.data.buffer] : [])
            break
        case Messages.VideoDownloaded:
            if (!message.blobURL) {
                respond.postMessage(message)
                break
            }

            let a = document.createElement("a")
            document.body.appendChild(a)
            
            a.href = message.blobURL
            a.download = message.Name
            a.click()

            setTimeout(() => {
                window.URL.revokeObjectURL(message.blobURL)
                document.body.removeChild(a)
                respond.postMessage(message)
            }, 500)

            break
    }
}


window.addEventListener('message', event => {
    if (event.data === "content_init") {
        respond = event.ports[0]
        proxy = event.ports[1]
        respond.onmessage = ReceiveFromBackground

        Debug.SetLoggingPort(respond)

        main().catch(e => {
            console.error(e)
            Debug.Log("Fatal error: " + e.toString() + "\n" + e.stack)
            throw e
        })
    }
})

async function main() {
    const worker_channel = new MessageChannel()

    worker = new Worker("/scripts/worker.js", { type: "module" })
    worker_port = worker_channel.port1
    worker_port.onmessage = ReceiveFromWorker

    worker.postMessage(chrome.runtime.getURL("/"), [])
    worker.postMessage("init", [ worker_channel.port2 ])

    worker_port.postMessage({
        type: Messages.VideoURL,
        dlurl: await dlurl.Promise
    })
}