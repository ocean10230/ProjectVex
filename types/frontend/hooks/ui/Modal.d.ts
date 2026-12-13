
declare type ActionsType = ReactNode[]

declare interface BaseModalInterface {
    Title: string | ReactNode
    Content: string | ReactNode
    Actions: ActionsType
    CloseButton?: boolean
}

declare interface ModalInterface extends BaseModalInterface {
    Display: boolean
    SetContent: (data: BaseModalInterface) => void
    SetDisplay: (Display: boolean, CloseButton?: boolean) => void
}