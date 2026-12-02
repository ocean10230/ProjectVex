// raw youtube ytInitialData type definition (trimmed)

declare type ytInitialData = {
    cards: any
    contents: {
        twoColumnWatchNextResults: {
            results: {
                results: {
                    contents: Results
                }
            }
            autoplay: any
            secondaryResults: any
        }
    }
}

declare type Results = [
    {
        videoPrimaryInfoRenderer: VideoPrimaryInfoRenderer
    },
    {
        videoSecondaryInfoRenderer: VideoSecondaryInfoRenderer
    }
]

declare interface VideoPrimaryInfoRenderer {
  title: Title
  viewCount: ViewCount
  trackingParams: string
  superTitleLink: SuperTitleLink
  dateText: DateText
  relativeDateText: RelativeDateText
}

declare interface Title {
  runs: Run[]
}

declare interface Run {
  text: string
}

declare interface ViewCount {
  videoViewCountRenderer: VideoViewCountRenderer
}

declare interface VideoViewCountRenderer {
  viewCount: ViewCount2
  shortViewCount: ShortViewCount
  originalViewCount: string
}

declare interface ViewCount2 {
  simpleText: string
}

declare interface ShortViewCount {
  simpleText: string
}

declare interface SuperTitleLink {
  runs: Run2[]
}

declare interface Run2 {
  text: string
}

declare interface DateText {
  simpleText: string
}

declare interface RelativeDateText {
  accessibility: Accessibility
  simpleText: string
}

declare interface Accessibility {
  accessibilityData: AccessibilityData
}

declare interface AccessibilityData {
  label: string
}

declare interface VideoSecondaryInfoRenderer {
  owner: Owner
  defaultExpanded: boolean
  descriptionCollapsedLines: number
  attributedDescription: AttributedDescription
}

declare interface Owner {
  videoOwnerRenderer: VideoOwnerRenderer
}

declare interface VideoOwnerRenderer {
  thumbnail: Thumbnail
  title: Title2
  subscriptionButton: SubscriptionButton
  navigationEndpoint: NavigationEndpoint2
  subscriberCountText: SubscriberCountText
  trackingParams: string
}

declare interface Thumbnail {
  thumbnails: Thumbnail2[]
}

declare interface Thumbnail2 {
  url: string
  width: number
  height: number
}

declare interface Title2 {
  runs: Run3[]
}

declare interface Run3 {
  text: string
  navigationEndpoint: NavigationEndpoint
}

declare interface NavigationEndpoint {
  clickTrackingParams: string
  commandMetadata: CommandMetadata
  browseEndpoint: BrowseEndpoint
}

declare interface CommandMetadata {
  webCommandMetadata: WebCommandMetadata
}

declare interface WebCommandMetadata {
  url: string
  webPageType: string
  rootVe: number
  apiUrl: string
}

declare interface BrowseEndpoint {
  browseId: string
  canonicalBaseUrl: string
}

declare interface SubscriptionButton {
  type: string
}

declare interface NavigationEndpoint2 {
  clickTrackingParams: string
  commandMetadata: CommandMetadata2
  browseEndpoint: BrowseEndpoint2
}

declare interface CommandMetadata2 {
  webCommandMetadata: WebCommandMetadata2
}

declare interface WebCommandMetadata2 {
  url: string
  webPageType: string
  rootVe: number
  apiUrl: string
}

declare interface BrowseEndpoint2 {
  browseId: string
  canonicalBaseUrl: string
}

declare interface SubscriberCountText {
  accessibility: Accessibility2
  simpleText: string
}

declare interface Accessibility2 {
  accessibilityData: AccessibilityData2
}

declare interface AccessibilityData2 {
  label: string
}

declare interface AttributedDescription {
  content: string
}

declare type MediaContainer = 'mp4' | 'webm' | 'm4a' | 'hls';
declare type StreamType = 'video' | 'audio' | 'audio/video';

declare interface ItagFormat {
  container: MediaContainer;
  type: StreamType;
  quality: string;
  hdr?: boolean;
  is3D?: boolean;
}

declare const YOUTUBE_ITAGS: Record<number, ItagFormat> = {
  160: { container: 'mp4', type: 'video', quality: '144p' },
  133: { container: 'mp4', type: 'video', quality: '240p' },
  134: { container: 'mp4', type: 'video', quality: '360p' },
  135: { container: 'mp4', type: 'video', quality: '480p' },
  136: { container: 'mp4', type: 'video', quality: '720p' },
  298: { container: 'mp4', type: 'video', quality: '720p60' },
  137: { container: 'mp4', type: 'video', quality: '1080p' },
  299: { container: 'mp4', type: 'video', quality: '1080p60' },
  264: { container: 'mp4', type: 'video', quality: '1440p' },
  138: { container: 'mp4', type: 'video', quality: '2160p60' },
  266: { container: 'mp4', type: 'video', quality: '2160p60' },

  278: { container: 'webm', type: 'video', quality: '144p' },
  302: { container: 'webm', type: 'video', quality: '720p60' },
  303: { container: 'webm', type: 'video', quality: '1080p60' },
  271: { container: 'webm', type: 'video', quality: '1440p' },
  308: { container: 'webm', type: 'video', quality: '1440p60' },
  313: { container: 'webm', type: 'video', quality: '2160p' },
  315: { container: 'webm', type: 'video', quality: '2160p60' },
  272: { container: 'webm', type: 'video', quality: '4320p' },

  139: { container: 'm4a', type: 'audio', quality: '48kbps' },
  140: { container: 'm4a', type: 'audio', quality: '128kbps' },
  141: { container: 'm4a', type: 'audio', quality: '256kbps' },
  171: { container: 'webm', type: 'audio', quality: '128kbps' },
  251: { container: 'webm', type: 'audio', quality: '160kbps' },

  45: { container: 'webm', type: 'audio/video', quality: '720p' },
  46: { container: 'webm', type: 'audio/video', quality: '1080p' },
  132: { container: 'hls', type: 'audio/video', quality: '240p' },
  151: { container: 'hls', type: 'audio/video', quality: '72p' },
}

declare type KnownItag = keyof typeof YOUTUBE_ITAGS
