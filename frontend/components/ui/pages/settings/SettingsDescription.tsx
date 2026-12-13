export default function OptionDescription({ Title, Description }: OptionDescriptorProps) {
    if (typeof(Title) === "string") return <div className="descriptor">
        <p>{Title}</p>
        { Description && <p className="desc">{Description}</p> }
    </div>
    
    return <div className="descriptor">
        {Title}
        { Description && <p className="desc">{Description}</p> }
    </div>
}