import axios from "xior"
import { ArrowUpCircle } from "lucide-react"
import Notify from "components/Notify"
import { extensionStorage } from "functions/Storage"
import PreferenceContext from "hooks/preferences/Youtube"

const UPDATE_STATE_KEY = "vex-update-state"
const NOTIFY_INTERVAL_LAUNCHES = 3
const RELEASES_API_URL = "https://api.github.com/repos/ocean10230/ProjectVex/releases/latest"

interface UpdateState {
    lastNotifiedVersion: string | null
    launchesSinceLastNotify: number
}

const DEFAULT_UPDATE_STATE: UpdateState = {
    lastNotifiedVersion: null,
    launchesSinceLastNotify: 0,
}

let hasCheckedThisLaunch = false

export const fetchLatestVersion = async (): Promise<string | null> => {
    try {
        const res = await axios.get(RELEASES_API_URL)
        const tag = res.data?.tag_name
        return typeof tag === "string" ? tag.replace(/^v/, "") : null
    } catch {
        return null
    }
}

const readUpdateState = async(): Promise<UpdateState> => {
    try {
        const raw = await extensionStorage.getItem(UPDATE_STATE_KEY)
        if (!raw) return DEFAULT_UPDATE_STATE
        const parsed = JSON.parse(raw) as Partial<UpdateState>
        return {
            lastNotifiedVersion: typeof parsed.lastNotifiedVersion === "string" ? parsed.lastNotifiedVersion : null,
            launchesSinceLastNotify: typeof parsed.launchesSinceLastNotify === "number" ? parsed.launchesSinceLastNotify : 0,
        }
    } catch {
        return DEFAULT_UPDATE_STATE
    }
}

const writeUpdateState = async (state: UpdateState): Promise<void> => {
    await extensionStorage.setItem(UPDATE_STATE_KEY, JSON.stringify(state))
}

const runUpdateCheck = async (): Promise<void> => {
    if (!PreferenceContext.getState().AutoCheckUpdates) return

    const currentVersion = chrome.runtime?.getManifest?.()?.version
    if (!currentVersion) return

    const latest = await fetchLatestVersion()
    if (!latest) return

    const state = await readUpdateState()

    if (latest === currentVersion) {
        if (state.lastNotifiedVersion !== null || state.launchesSinceLastNotify !== 0) {
            await writeUpdateState(DEFAULT_UPDATE_STATE)
        }
        return
    }

    const isFirstDetection = state.lastNotifiedVersion !== latest
    const nextLaunches = isFirstDetection ? 0 : state.launchesSinceLastNotify + 1
    const shouldNotify = isFirstDetection || nextLaunches >= NOTIFY_INTERVAL_LAUNCHES

    if (shouldNotify) {
        Notify(`Update available: v${latest}`, ArrowUpCircle)
    }

    await writeUpdateState({
        lastNotifiedVersion: latest,
        launchesSinceLastNotify: shouldNotify ? 0 : nextLaunches,
    })
}

export default function CheckForUpdates(): void {
    if (hasCheckedThisLaunch) return
    hasCheckedThisLaunch = true

    if (PreferenceContext.persist.hasHydrated()) {
        void runUpdateCheck()
        return
    }

    const unsub = PreferenceContext.persist.onFinishHydration(() => {
        unsub()
        void runUpdateCheck()
    })
}
