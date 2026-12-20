import { useEffect } from 'preact/hooks'
import { Toaster } from 'react-hot-toast'
import { HashRouter, Route, Routes } from 'react-router-dom'

import i18n from 'frontend/i18n'
import PreferenceContext from 'hooks/preferences/Youtube'

import Pages from 'frontend/static/PageExports'
import PageWrapper from 'motion/Wrap'

import Header from 'components/layout/Header'

import ModalRenderer from 'hooks/utilities/Modal'
import ThemeHandlers from 'hooks/themes/Hooks'
import DownloadHandlers from 'hooks/downloads/Handler'

import ValidateApiKey from 'validation/ApiValidator'
import CheckForUpdates from 'validation/UpdateChecker'
import { MappedRoutes } from 'frontend/static/Routes'

export function App() {
    const language = PreferenceContext((state) => state.Language)

    useEffect(() => {
        if (language && i18n.language !== language) {
            void i18n.changeLanguage(language)
        }
        document.documentElement.lang = language || 'en'
    }, [language])

    ThemeHandlers()
    DownloadHandlers()
    ValidateApiKey()
    CheckForUpdates()
  
    return (
        <div className="shell">
            <div className="wrapper">
                <ModalRenderer />

                <HashRouter>
                    <Header />
                    
                    <Toaster 
                        position="bottom-right"
                        containerClassName='absolute z-100 pointer-events-none'
                        containerStyle={{
                            position: "absolute",
                            right: 6,
                            bottom: 7,
                            
                        }}
                    />

                    <Routes>
                        {MappedRoutes.map((e) => <Route path={e.path} element={<PageWrapper key={e.path}><e.element/></PageWrapper>} />)}

                        <Route path="/settings/*" element={<PageWrapper key="danhbeo"><Pages.Settings/></PageWrapper>}>
                            <Route path="download" element={<PageWrapper key="download"><Pages.DownloadSetting/></PageWrapper>} />
                            <Route path="appearance" element={<PageWrapper key="appearance"><Pages.Appearance/></PageWrapper>} />
                            <Route path="preference" element={<PageWrapper key="preferences"><Pages.Preference/></PageWrapper>} />
                            <Route path="instance" element={<PageWrapper key="instance"><Pages.Instance/></PageWrapper>} />
                            <Route path="about" element={<PageWrapper key="about"><Pages.About/></PageWrapper>} />
                        </Route>
                    </Routes>
                </HashRouter>
            </div>
        </div>
    )
}