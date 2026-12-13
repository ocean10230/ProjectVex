import Pages from "frontend/static/PageExports"

export const MappedRoutes = [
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