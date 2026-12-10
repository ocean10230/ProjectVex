import type { ReactNode } from "preact/compat";

export default function OptionDescription({ Title, Description }: { Title: string | ReactNode; Description?: string }) {
    return <div className="flex flex-col leading-3.5">
        <p>{Title}</p>
        { Description && <p className="w-3/4 text-xs font-normal text-muted">{Description}</p> }
    </div>
}