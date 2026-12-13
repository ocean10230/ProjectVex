export default function SettingHeader({ Title, Description }: { Title: string, Description: string }) {
    return <>
        <div className="header">
            <p className="font-medium text-base">{Title}</p>
            <p className="text-sm text-muted">{Description}</p>
        </div>
        <hr className="divider" />
    </>
}