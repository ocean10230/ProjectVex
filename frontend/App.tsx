import { Toaster } from 'react-hot-toast'
import { HashRouter, Route, Routes } from 'react-router-dom'

import Pages from 'frontend/PageExports'
import PageWrapper from 'motion/Wrap'

import Header from 'components/layout/Header'

import ModalRenderer from 'hooks/utilities/Modal'
import ThemeHandlers from 'hooks/themes/Hooks'
import DownloadHandlers from 'hooks/downloads/Handler'

import ValidateApiKey from 'validation/ApiValidator'
import CheckForUpdates from 'validation/UpdateChecker'

const MappedRoutes = [
  {
    path: "/",
    element: Pages.Main
  },
  {
    path: "/history",
    element: Pages.DownloadHistory
  },
  {
    path: "/download",
    element: Pages.VideoDownloading
  },
  {
    path: "/download-thumbnail",
    element: Pages.ThumbnailDownloading
  }
]

export function App() {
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
                        containerStyle={{
                            position: 'absolute',
                            bottom: 6,
                            right: 7,
                            zIndex: 100,
                            pointerEvents: 'none'
                        }}
                    />

                    <Routes>
                        {MappedRoutes.map((e) => <Route path={e.path} element={<PageWrapper key={e.path}><e.element/></PageWrapper>} />)}

                        <Route path="/settings/*" element={<PageWrapper key="danhbeo"><Pages.Settings/></PageWrapper>}>
                            <Route path="download" element={<PageWrapper key="download"><Pages.DownloadSetting/></PageWrapper>} />
                            <Route path="appearance" element={<PageWrapper key="appearance"><Pages.Appearance/></PageWrapper>} />
                            <Route path="preference" element={<PageWrapper key="preferences"><Pages.Preference/></PageWrapper>} />
                            <Route path="about" element={<PageWrapper key="about"><Pages.About/></PageWrapper>} />
                        </Route>
                    </Routes>
                </HashRouter>
            </div>
        </div>
    )
}