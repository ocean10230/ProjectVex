import ThemeContext from "frontend/manager/themes/Display"
import { Bug, ExternalLink, PlayIcon, Tag } from "lucide-react"

export function About() {
    const Context = ThemeContext()

    return (
        <div className="leading-4 h-full">
            {
                !Context.Compacted && <>
                    <p className="font-medium">Project Info</p>
                    <p className="text-sm text-muted">Extension technicalities & credits</p>
                    <hr className="text-muted/20 my-3" />
                </>
            }

            <div className="flex flex-col gap-4">
                <div className="flex items-center gap-3">
                    <div className="size-8 rounded-lg primary-element flex items-center justify-center shrink-0">
                        <PlayIcon className="fill-white size-4 stroke-white" />
                    </div>
                    <div className="flex flex-col">
                        <p className="font-semibold text-base leading-4.5">
                            {chrome.runtime?.getManifest().name || "ProjectDev"}
                            {" "}
                        </p>
                        <p className="text-xs text-muted leading-4">{chrome.runtime?.getManifest().version_name || "0.0.0"} · Chrome Extension</p>
                    </div>
                </div>

                <hr className="text-muted/20" />

                <div className="flex flex-col compacted:gap-0.5 gap-1">
                    <div className="group flex items-center gap-2 text-xs font-normal bg-linear-135 from-s to-s1 border border-s2 p-2 rounded-lg transition-colors duration-200 hover:from-s1/75 hover:to-s1 hover:border-s3 cursor-pointer">
                        <ExternalLink className="size-6 text-muted p-1.25 bg-s2 rounded-lg transition-colors duration-200 group-hover:bg-red-500 group-hover:text-white" />
                        Repository
                    </div>
                    <div className="group flex items-center gap-2 text-xs font-normal bg-linear-135 from-s to-s1 border border-s2 p-2 rounded-lg transition-colors duration-200 hover:from-s1/75 hover:to-s1 hover:border-s3 cursor-pointer">
                        <Bug className="size-6 text-muted p-1.25 bg-s2 rounded-lg transition-colors duration-200 group-hover:bg-red-500 group-hover:text-white" />
                        Bug report
                    </div>
                    <div className="group flex items-center gap-2 text-xs font-normal bg-linear-135 from-s to-s1 border border-s2 p-2 rounded-lg transition-colors duration-200 hover:from-s1/75 hover:to-s1 hover:border-s3 cursor-pointer">
                        <Tag className="size-6 text-muted p-1.25 bg-s2 rounded-lg transition-colors duration-200 group-hover:bg-red-500 group-hover:text-white" />
                        Changelog
                    </div>
                    <div className="group flex items-center gap-2 text-xs font-normal bg-linear-135 from-s to-s1 border border-s2 p-2 rounded-lg transition-colors duration-200 hover:from-s1/75 hover:to-s1 hover:border-s3 cursor-pointer">
                        <Tag className="size-6 text-muted p-1.25 bg-s2 rounded-lg transition-colors duration-200 group-hover:bg-red-500 group-hover:text-white" />
                        Changelog
                    </div>
                </div>

                <hr className="text-muted/20" />

                <div className="bg-linear-135 from-primary/50 to-primary/50 p-2 px-2.5 rounded-lg text-xs font-normal">
                    This project is independent licensed under the polyform noncommercial 1.0.0 license and not affiliated or
                    endorsed by Youtube or Google LLC
                </div>
            </div>
        </div>
    )
}