import { General, Messages } from 'src/Config'
import { DynamicPromise } from "core/utility/Promise"

export let Response: null | ReturnType<typeof DynamicPromise<ProxyResult>> = DynamicPromise<ProxyResult>()
let Streaming: Worker

export const SpawnWorker = async () => {
    Streaming = new Worker("/scripts/http_stream.js")
    await new Promise(resolve => { Streaming.onmessage = resolve })
    return Streaming
}

export const ProxyFetch = async (request: ProxiedFetch, worker: MessagePort) => {
    if (General.ShowLogs.Proxies) console.log("Proxying", request.url)
    Response = DynamicPromise()
    worker.postMessage({ "type": Messages.RequestProxiedFetch, "request": request })
    if (General.ShowLogs.Proxies) console.log('Proxied', request.url)
    return await Response.Promise
}