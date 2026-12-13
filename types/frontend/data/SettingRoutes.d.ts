declare type RouteItem = [LucideIcon, string, string]

declare interface RouteCategory {
  title: string
  page: RouteItem[]
}