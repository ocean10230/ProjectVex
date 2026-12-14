import { Settings, Download, ChevronLeft } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

import Logo from 'components/layout/Logo'
import PreferenceContext from 'hooks/preferences/Youtube'

export default function Header() {
    const { t } = useTranslation()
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
                <button onClick={() => navigate("/")} className="back"><ChevronLeft className="size-4 smooth"/> {t("common.back")}</button>
                : !cannotNav && <>
                    <button title={t("header.settings")} onClick={() => navigate("/settings/download")}>
                        <Settings className="size-4" />
                    </button>
                    {
                        HistoryEnabled &&
                        <button title={t("header.history")} onClick={() => navigate("/history")}>
                            <Download className="size-4" />
                        </button>
                    }
                </>
            }
        </div>
    </header>
}