import { Settings, Download, ChevronLeft } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'

import Logo from 'components/layout/Logo'
import PreferenceContext from 'hooks/preferences/Youtube'

export default function Header() {
    const navigate = useNavigate()
    const location = useLocation()

    const HistoryEnabled = PreferenceContext(state => state.SaveHistory)
    const cannotNav = (/\/download/).test(location.pathname)
    const canNavBack = (/\/settings\/(.+)|\/history/).test(location.pathname)

    return <header className="header">
        <div className="logo">
            <Logo />
            { chrome.runtime?.getManifest().name || "ProjectDev" }
        </div>

        <div className="actions">
            {
                canNavBack ?
                <button onClick={() => navigate("/")} className="back"><ChevronLeft className="size-4 smooth"/> Back</button>
                : !cannotNav && <>
                    <button title="Settings" onClick={() => navigate("/settings/download")}>
                        <Settings className="size-4" />
                    </button>
                    {
                        HistoryEnabled &&
                        <button title="History" onClick={() => navigate("/history")}>
                            <Download className="size-4" />
                        </button>
                    }
                </>
            }
        </div>
    </header>
}