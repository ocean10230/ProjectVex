export function Radio({ selected }: RadioProps) {
  return <div className={`radio ${selected ? "selected" : ""}`}>
        <div className="fill"></div>
    </div>
}