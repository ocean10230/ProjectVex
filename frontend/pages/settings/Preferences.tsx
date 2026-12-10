import Switch from "components/ui/Switch"
import ThemeContext from "hooks/themes/Display"
import PreferenceContext from "hooks/preferences/Youtube"
import OptionDescription from "frontend/components/ui/pages/SettingsDescription"

export function Preference() {
    const Settings = PreferenceContext()
    const Context = ThemeContext()

    return (
        <div className="leading-4 h-full">
            {
                !Context.Compacted && <>
                    <p className="font-medium">Preference</p>
                    <p className="text-sm text-muted">Functionality adjustment</p>
                    <hr className="text-muted/20 my-3 compact:my-2" />
                </>
            }


            <div className="flex flex-col gap-3">
                <div className="w-full justify-between flex flex-col gap-2 text-sm font-medium">
                    <div className="flex flex-col leading-3.5">
                        <p>Youtube API Key <span className="bg-clip-text primary-element text-transparent">*</span></p>
                        <p className="text-xs font-normal text-muted">
                            The key for Youtube's processing interface the popup will use to get the metadata
                            of the video <span className={"compact:hidden"}>(channel, title, description, etc)</span>
                        </p>
                    </div>

                    <input
                        value={Settings.YoutubeApiKey}
                        onInput={(e) => Settings.SetYoutubeApiKey((e.target as HTMLInputElement).value)}
                        placeholder="Youtube API V3 Key"
                        className="[-webkit-text-security:disc] [text-security:disc] p-1 px-2 bg-s2 border outline-none border-muted/50 focus-within:border-primary rounded-lg text-sm font-normal disabled:opacity-40"
                    />
                </div>

                <div className="w-full justify-between flex items-center text-sm font-medium">
                    <div className="w-80">
                        <OptionDescription
                            Title="Confirmation"
                            Description="Ask to confirm the downloaded file to prevent waste of resources"
                        />
                    </div>
                    
                    <Switch
                        Checked={Settings.Confirmation}
                        OnChecked={(v) => Settings.SetConfirmation(v)}
                    />
                </div>

                <div className="w-full justify-between flex items-center text-sm font-medium">
                    <OptionDescription
                        Title="Close on completion"
                        Description="Automatically close this pop-up after done downloading"
                    />

                    <Switch
                        Checked={Settings.CloseOnCompletion}
                        OnChecked={(v) => Settings.SetCloseOnCompletion(v)}
                    />
                </div>

                <div className="w-full justify-between flex items-center text-sm font-medium">
                    <div className="flex flex-col leading-3.5">
                        <p>Static placeholders</p>
                        <p className="text-xs font-normal text-muted w-50">
                            Uses a skeleton block to represent a loading item instead of a loading screen
                        </p>
                    </div>
                    <Switch
                        Checked={Settings.StaticPlaceholders}
                        OnChecked={(v) => Settings.SetStaticPlaceholders(v)}
                    />
                </div>

                <div className="w-full justify-between flex items-center text-sm font-medium">
                    <OptionDescription
                        Title={<p>Send anonymized analytics <span className="text-xs p-px font-mono bg-primary/50 border border-secondary/60 px-2 rounded-md leading-0">BETA</span></p>}
                        Description="Allow the extension to send analytics for our website"
                    />
                
                    <Switch
                        Checked={Settings.SendAnonymizedAnalytics}
                        OnChecked={(v) => Settings.SetSendAnonymizedAnalytics(v)}
                    />
                </div>

                <div className="w-full justify-between flex items-center text-sm font-medium">
                    <OptionDescription
                        Title={<p>Automatic error report <span className="text-xs p-px font-mono bg-primary/50 border border-secondary/60 px-2 rounded-md leading-0">BETA</span></p>}
                        Description="When an error occur, this optionw will report the trace and the error to our server if it's enabled"
                    />

                    <Switch
                        Checked={Settings.AutomaticErrorReport}
                        OnChecked={(v) => Settings.SetAutomaticErrorReport(v)}
                    />
                </div>

                <div className="w-full justify-between flex items-center text-sm font-medium">
                    <OptionDescription
                        Title="Check for updates"
                        Description="Automatically check for new updates on launch"
                    />

                    <Switch
                        Checked={Settings.AutoCheckUpdates}
                        OnChecked={(v) => Settings.SetAutoCheckUpdates(v)}
                    />
                </div>
            </div>
        </div>
    )
}