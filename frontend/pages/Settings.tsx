import { Fragment } from "preact/compat"
import { useLocation, Outlet } from "react-router-dom"
import { AnimatePresence } from "framer-motion"
import { Activity, Download, Info, Palette, PersonStanding } from "lucide-react"
import { useTranslation } from "react-i18next"

import { SettingTab } from "components/ui/pages/settings/SettingTab"
import ColorContext from "hooks/themes/Display"

const Routes: RouteCategory[] = [
    {
        title: "settings.sidebar.general",
        page: [
            [Download, "settings.sidebar.download", "/settings/download"],
            [Palette, "settings.sidebar.appearance", "/settings/appearance"],
            [PersonStanding, "settings.sidebar.preference", "/settings/preference"],
        ],
    },
    {
        title: "",
        page: [
            [Activity, "settings.sidebar.instance", "/settings/instance"],
            [Info, "settings.sidebar.about", "/settings/about"],
        ],
    },
];

export function Settings() {
    const { t } = useTranslation();
    const location = useLocation();
    const colors = ColorContext()

    return (
        <div className="settings">
            <div className="sidebar">
                {Routes.map((Route, i) => (
                    <Fragment key={i}>
                        <div className="catagory">
                            {Route.title && !colors.Compacted && <p className="title">{t(Route.title)}</p>}

                            {Route.page.map((pg) => (
                                <SettingTab
                                    key={pg[2]}
                                    Selected={location.pathname.includes(pg[2])}
                                    Title={t(pg[1])}
                                    Icon={pg[0]}
                                    Path={pg[2]}
                                />
                            ))}
                        </div>

                        {i < Routes.length - 1 && <hr className="divider" />}
                    </Fragment>
                ))}
            </div>

            {/* Dynamic Content Display Area */}
            <div className="content">
                <AnimatePresence>
                    <Outlet />
                </AnimatePresence>

                <div className="fade" />
            </div>
        </div>
    );
}