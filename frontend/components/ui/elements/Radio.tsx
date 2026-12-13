export function Radio({ selected }: RadioProps) {
  return <div className={`radio ${
        selected ? "bg-primary" : "bg-primary/0 border"
    }`}>
        <div className={`fill ${
            selected ? "opacity-100" : "opacity-0"
        }`}></div>
    </div>
}