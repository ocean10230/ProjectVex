export const General = {
    OutputFolder: "/yt-dlp",

    ShowLogs: {
        FFMpeg: true,
        Messages: false,
        Frontend: false,
        Proxies: false,
        "YT-DLP_Download": false,
        Systems: false,
        FilesystemBridge: true,
    }
}

export const Messages = {
    VideoDownloaded: "Downloaded",
    VideoURL: "TargetedVideoURL",
    Downloaded: "DownloadedToSystem",

    PushVideoQuality: "AddResolution",
    PushAudioQuality: "AddAudio",

    RequestProxiedFetch: "Proxy",
    ProxyResult: "ProxyResult",
    DownloadVideo: "DownloadFormat",
    PreloadFFmpeg: "PreloadFFmpeg",

    RuntimeInitialization: "PyodideInitialized",
    Sandbox: "Evaluate",
    SandboxResult: "EvaluationResult",

    Console: "PushDebugLogs",
    IframePosition: "ChangeIframePosition",
    IframeScale: "ChangeIframeScale",

    ClosePopup: "ClosePopup",
    StopDownload: "TerminateDownloadWorker",
    GetNativeFSSetting: "GetNativeFSSetting",
    NativeFSSetting: "NativeFSSetting",
    NativeFSRequest: "NativeFSRequest",
    NativeFSResponse: "NativeFSResponse"
}

export const UIConfig = {
    Width: 560,
    Height: 460,
    Inset: 5
}

export const APIConfig = {
    REQUEST_TIMEOUT_MS: 10000
}

export const InitializeConfig = {
    DYNAMIC_MODULE_ERROR: "dynamic module does not define module export function",
    MAX_PYODIDE_RETRIES: 3,
    PYODIDE_RETRY_DELAY_MS: 500
}