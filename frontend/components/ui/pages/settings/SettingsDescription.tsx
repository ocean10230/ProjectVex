export default function OptionDescription({ Title, Description }: OptionDescriptorProps) {
    if (typeof(Title) === "string") return <div className="flex flex-col leading-3.5">
        <p>{Title}</p>
        { Description && <p className="w-3/4 text-xs font-normal text-muted">{Description}</p> }
    </div>
    
    return <div className="flex flex-col leading-3.5">
        {Title}
        { Description && <p className="w-3/4 text-xs font-normal text-muted">{Description}</p> }
    </div>
}