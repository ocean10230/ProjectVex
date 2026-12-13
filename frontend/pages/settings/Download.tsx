import Switch from "components/ui/elements/Switch"
import CustomDropdown from "components/ui/elements/Dropdown"
import OptionDescription from "components/ui/pages/settings/SettingsDescription"
import PreferenceContext from "hooks/preferences/Youtube"
import ThemeContext from "hooks/themes/Display"

const FFmpegLoadLabels: Record<FFmpegLoadModeType, string> = {
    on_demand: "When needed",
    on_load: "On Startup",
    on_download: "Download start",
}

const FFmpegLoadByLabel: Record<string, FFmpegLoadModeType> = {
    "When needed": "on_demand",
    "On Startup": "on_load",
    "Download start": "on_download",
}

export function DownloadSetting() {
    const Settings = PreferenceContext()
    const Context = ThemeContext()

    return (
        <div className="leading-4">
            {
                !Context.Compacted && <>
                    <p className="font-medium">Downloads</p>
                    <p className="text-sm text-muted">File handling and save preferences</p>

                    <hr className="text-muted/20 my-3" />
                </>
            }

            <div className="flex flex-col gap-3">
                <div className="option">
                    <OptionDescription
                        Title="File name template"
                        Description="Use a custom output file names instead of the default format"
                    />

                    <div>
                        <Switch
                            Checked={Settings.UseCustomFileNameTemplate}
                            OnChecked={(v) => Settings.SetUseCustomFileNameTemplate(v)}
                        />
                    </div>
                </div>

                <div className="w-full flex flex-col gap-1 text-sm font-medium">
                    <input
                        type="text"
                        disabled={!Settings.UseCustomFileNameTemplate}
                        value={Settings.FileNameTemplate}
                        onInput={(e) => Settings.SetFileNameTemplate((e.target as HTMLInputElement).value)}
                        placeholder="{title} - {creator} [{id}]"
                        className="transition-opacity duration-200 p-1 px-2 bg-s2 border outline-none border-muted/50 focus-within:border-primary rounded-lg text-sm font-normal disabled:opacity-40 disabled:cursor-not-allowed"
                    />
                    
                    <p className="text-xs font-normal text-muted">
                        Variables: {"{title}"}, {"{creator}"}, {"{id}"}, {"{date}"}, {"{resolution}"}, {"{ext}"}, {"{format_id}"}
                    </p>
                </div>

                <div className="option">
                    <OptionDescription
                        Title="Save history"
                        Description="Save some metadata of the videos that were downloaded"
                    />

                    <div>
                        <Switch
                            Checked={Settings.SaveHistory}
                            OnChecked={(v) => Settings.SetSaveHistory(v)}
                        />
                    </div>
                </div>

                <div className="option">
                    <OptionDescription
                        Title="Bridge load when"
                        Description="Adjust the time the extension intialize FFMpeg"
                    />

                    <CustomDropdown
                        value={FFmpegLoadLabels[Settings.FFmpegLoadMode] ?? "When needed"}
                        className="w-full"
                        options={["When needed", "On Startup", "Download start"]}
                        onChange={(v) => Settings.SetFFmpegLoadMode(FFmpegLoadByLabel[v] ?? "on_demand")}
                    />
                </div>

                <div className="option">
                    <OptionDescription
                        Title="Use NativeFS"
                        Description="Save all the files your selected directory instead of storing it inside your RAM"
                    />

                    <div>
                        <Switch
                            Checked={Settings.UseNativeFS}
                            OnChecked={(v) => Settings.SetUseNativeFS(v)}
                        />
                    </div>
                </div>

                <div className={`option ${!Settings.UseNativeFS ? "opacity-40 pointer-events-none" : ""}`}>
                    <OptionDescription
                        Title="Allow 1080p+ videos"
                        Description="Do not filter out video resolutions above 1080p when NativeFS is enabled"
                    />

                    <div>
                        <Switch
                            Checked={Settings.AllowHighResWithNativeFS}
                            OnChecked={(v) => Settings.SetAllowHighResWithNativeFS(v)}
                        />
                    </div>
                </div>

                <div className={`option ${!Settings.UseNativeFS ? "opacity-40 pointer-events-none" : ""}`}>
                    <OptionDescription
                        Title="Allow 2GB+ files"
                        Description="Don't filter out 2GB+ file (MEMFS limit) when NativeFS is on"
                    />

                    <div>
                        <Switch
                            Checked={Settings.AllowLargeFilesWithNativeFS}
                            OnChecked={(v) => Settings.SetAllowLargeFilesWithNativeFS(v)}
                        />
                    </div>
                </div>
            </div>
        </div>
    )
}