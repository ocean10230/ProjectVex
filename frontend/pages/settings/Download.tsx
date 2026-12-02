import Switch from "components/ui/Switch"
import PreferenceContext from "hooks/preferences/Youtube"
import ThemeContext from "frontend/manager/themes/Display"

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
                <div className="w-full justify-between flex items-center text-sm font-medium">
                    <p>File name template</p>
                    <input
                        type="text"
                        value={Settings.FileNameTemplate}
                        onInput={(e) => Settings.SetFileNameTemplate((e.target as HTMLInputElement).value)}
                        placeholder="{title}/{creator}/{id}"
                        className="p-1 px-2 bg-s2 border outline-none border-muted/50 focus-within:border-primary rounded-lg text-sm font-normal"
                    />
                </div>

                <div className="w-full justify-between flex items-center text-sm font-medium">
                    <div>
                        <p>Save history</p>
                        <p className="w-3/4 text-xs text-muted">Save metadata of the videos that were downloaded</p>
                    </div>

                    <div>
                        <Switch
                            Checked={Settings.SaveHistory}
                            OnChecked={(v) => Settings.SetSaveHistory(v)}
                        />
                    </div>
                </div>
            </div>
        </div>
    )
}