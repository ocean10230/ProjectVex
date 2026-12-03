declare interface QualityItemProps {
    resolution: number | string
    detail: string
    selected: boolean
    onSelect: () => void
}