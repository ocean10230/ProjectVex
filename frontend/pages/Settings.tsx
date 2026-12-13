import { Fragment } from "preact/compat"
import { useLocation, Outlet } from "react-router-dom"
import { AnimatePresence } from "framer-motion"
import { Download, Info, Palette, PersonStanding } from "lucide-react"

import { SettingTab } from "components/ui/pages/settings/SettingTab"
import ColorContext from "hooks/themes/Display"

const Routes: RouteCategory[] = [
    {
        title: "General",
        page: [
            [Download, "Download", "/settings/download"],
            [Palette, "Appearance", "/settings/appearance"],
            [PersonStanding, "Preference", "/settings/preference"],
        ],
    },
    {
        title: "",
        page: [[Info, "About", "/settings/about"]],
    },
];

export function Settings() {
    const location = useLocation();
    const colors = ColorContext()

    return (
        <div className="settings">
            <div className="sidebar">
                {Routes.map((Route, i) => (
                    <Fragment key={i}>
                        <div className="catagory">
                            {Route.title && !colors.Compacted && <p className="title">{Route.title}</p>}

                            {Route.page.map((pg) => (
                                <SettingTab
                                    key={pg[2]}
                                    Selected={location.pathname.includes(pg[2])}
                                    Title={pg[1]}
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