import { useNavigate } from "react-router-dom"

export function SettingTab({ Title, Icon, Selected, Path }: SettingTabProps) {
    const navigate = useNavigate()

    return  <div className={`tab ${Selected && "selected"}`}
        onClick={() => navigate(Path)}
    >
        <Icon className="icon" />
        <p>{Title}</p>
    </div>
}