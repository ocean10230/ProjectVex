export default function SettingHeader({ Title, Description }: SettingHeaderProps) {
    return <>
        <div className="header">
            <p className="title">{Title}</p>
            <p className="description">{Description}</p>
        </div>
        <hr className="divider" />
    </>
}