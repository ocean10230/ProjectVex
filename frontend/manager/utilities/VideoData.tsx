import { create } from 'zustand'

export const VideoCoordinator = create<NewVideoStateManager>()((set) => ({
    YoutubeData: undefined,
    SetYoutubeData: (data) => set({ YoutubeData: data }),

    Thumbnails: "",
    SetThumbnails: (thumbnails) => set({ Thumbnails: thumbnails }),

    Qualities: [],
    SetQualities: (qualities) => set({ Qualities: qualities }),

    VideoInfoStatus: "idle",
    SetVideoInfoStatus: (status) => set({ VideoInfoStatus: status }),

    PyodideLoaded: false,
    SetPyodideLoaded: (loaded) => set({ PyodideLoaded: loaded }),

    SelectedFormat: {
        FormatString: "bv*[vcodec^=avc1]+ba[acodec^=m4a]/bv*[ext=mp4]+ba[ext=m4a]/b[ext=mp4]/b",
        ID: 135 as KnownItag,
    },
    SetSelectedFormat: (format) => set({ SelectedFormat: format }),
}))

/**[
    {
        "videoPrimaryInfoRenderer": {
            "title": {
                "runs": [
                    {
                        "text": "If You Can't Afford GTA 6 Play This."
                    }
                ]
            },
            "viewCount": {
                "videoViewCountRenderer": {
                    "viewCount": {
                        "simpleText": "17,208 views"
                    },
                    "shortViewCount": {
                        "simpleText": "17K views"
                    },
                    "originalViewCount": "17208"
                }
            },
            "trackingParams": "CK8DEMyrARgAIhMIz_7ppdezmAMVMQGDAx2r-R8M",
            "superTitleLink": {
                "runs": [
                    {
                        "text": "#gta6"
                    },
                    {
                        "text": " "
                    },
                    {
                        "text": "#roblox"
                    }
                ]
            },
            "dateText": {
                "simpleText": "Nov 29, 2026"
            },
            "relativeDateText": {
                "accessibility": {
                    "accessibilityData": {
                        "label": "3 days ago"
                    }
                },
                "simpleText": "3d ago"
            }
        }
    },
    {
        "videoSecondaryInfoRenderer": {
            "owner": {
                "videoOwnerRenderer": {
                    "thumbnail": {
                        "thumbnails": [
                            {
                                "url": "https://yt3.ggpht.com/7V_8HJu9CazU2DSAPjTmo3FgqzmyYNR17_PBHRB16z00WDKiiqlKqz2uS4rbj1qhEO_Uyda-=s48-c-k-c0x00ffffff-no-rj",
                                "width": 48,
                                "height": 48
                            },
                            {
                                "url": "https://yt3.ggpht.com/7V_8HJu9CazU2DSAPjTmo3FgqzmyYNR17_PBHRB16z00WDKiiqlKqz2uS4rbj1qhEO_Uyda-=s88-c-k-c0x00ffffff-no-rj",
                                "width": 88,
                                "height": 88
                            },
                            {
                                "url": "https://yt3.ggpht.com/7V_8HJu9CazU2DSAPjTmo3FgqzmyYNR17_PBHRB16z00WDKiiqlKqz2uS4rbj1qhEO_Uyda-=s176-c-k-c0x00ffffff-no-rj",
                                "width": 176,
                                "height": 176
                            }
                        ]
                    },
                    "title": {
                        "runs": [
                            {
                                "text": "Bot911yett",
                                "navigationEndpoint": {
                                    "clickTrackingParams": "CK4DEOE5IhMIz_7ppdezmAMVMQGDAx2r-R8MygEE0Cmi6Q==",
                                    "commandMetadata": {
                                        "webCommandMetadata": {
                                            "url": "/@Bot911yett",
                                            "webPageType": "WEB_PAGE_TYPE_CHANNEL",
                                            "rootVe": 3611,
                                            "apiUrl": "/youtubei/v1/browse"
                                        }
                                    },
                                    "browseEndpoint": {
                                        "browseId": "UCPYvH-SGy26Wa5TKGD7TUVQ",
                                        "canonicalBaseUrl": "/@Bot911yett"
                                    }
                                }
                            }
                        ]
                    },
                    "subscriptionButton": {
                        "type": "FREE"
                    },
                    "navigationEndpoint": {
                        "clickTrackingParams": "CK4DEOE5IhMIz_7ppdezmAMVMQGDAx2r-R8MygEE0Cmi6Q==",
                        "commandMetadata": {
                            "webCommandMetadata": {
                                "url": "/@Bot911yett",
                                "webPageType": "WEB_PAGE_TYPE_CHANNEL",
                                "rootVe": 3611,
                                "apiUrl": "/youtubei/v1/browse"
                            }
                        },
                        "browseEndpoint": {
                            "browseId": "UCPYvH-SGy26Wa5TKGD7TUVQ",
                            "canonicalBaseUrl": "/@Bot911yett"
                        }
                    },
                    "subscriberCountText": {
                        "accessibility": {
                            "accessibilityData": {
                                "label": "4.81 thousand subscribers"
                            }
                        },
                        "simpleText": "4.81K subscribers"
                    },
                    "trackingParams": "CK4DEOE5IhMIz_7ppdezmAMVMQGDAx2r-R8M"
                }
            },

            "defaultExpanded": false,
            "descriptionCollapsedLines": 3,
            "attributedDescription": {
                "content": "Gta 6 looks so bad\n#roblox #gta6 \n\nBecome a Member:    / @bot911yett  \nDiscord Server -   / discord  "
            }
        }
    }
] */