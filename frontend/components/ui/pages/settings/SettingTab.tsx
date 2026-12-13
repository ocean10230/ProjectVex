import { useNavigate } from "react-router-dom"

export function SettingTab({ Title, Icon, Selected, Path }: SettingTabProps) {
    const navigate = useNavigate()

    return  <div className={`tab ${Selected && "selected"}`}
        onClick={() => navigate(Path)}
    >
        <Icon className={"compact:hidden transition-colors duration-150 size-6.5 p-1.5 rounded-lg " + (Selected ? "bg-primary/50" : "bg-s1")} />
        <p>{Title}</p>
    </div>
}