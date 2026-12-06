import { Check, Monitor, Moon, Palette, SlidersHorizontal, Sun } from 'lucide-react'
import { Button } from '../../components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select'
import { Slider } from '../../components/ui/slider'
import { useDemo } from '../../lib/use-demo'

const accents = [
  { name: 'Steel blue', value: '#82a6d9' },
  { name: 'Ocean', value: '#6fa6b6' },
  { name: 'Sage', value: '#78a995' },
  { name: 'Sand', value: '#c29c70' },
]

function PreferenceToggle({
  checked,
  description,
  label,
  onChange,
}: {
  checked: boolean
  description: string
  label: string
  onChange: (checked: boolean) => void
}) {
  return (
    <div className="preference-row">
      <div><strong>{label}</strong><p>{description}</p></div>
      <button
        aria-checked={checked}
        aria-label={label}
        className={`switch${checked ? ' switch-on' : ''}`}
        onClick={() => onChange(!checked)}
        role="switch"
        type="button"
      ><span /></button>
    </div>
  )
}

export function SettingsPage() {
  const { settings, persistenceError, updateSettings, notify } = useDemo()

  return (
    <div className="page-content settings-page">
      <div className="page-heading-row">
        <div>
          <div className="breadcrumb"><span>ACCOUNT</span><i>/</i> SETTINGS</div>
          <h1>Preferences</h1>
          <p className="page-subtitle">A few thoughtful defaults to make VLYO feel like yours.</p>
        </div>
        <span className={`settings-local-badge${persistenceError ? ' settings-storage-error' : ''}`}>
          <span /> {persistenceError ? 'STORAGE UNAVAILABLE' : 'SAVED IN THIS BROWSER'}
        </span>
      </div>
      {persistenceError && (
        <p className="settings-storage-warning" role="alert">
          Browser storage is unavailable. Preference changes may not survive a refresh.
        </p>
      )}

      <div className="settings-layout">
        <div className="settings-main">
          <section className="settings-card">
            <div className="settings-card-heading">
              <span className="settings-heading-icon"><Palette size={17} /></span>
              <div><h2>Appearance</h2><p>Set the look and feel of your workspace.</p></div>
            </div>
            <div className="preference-row theme-row">
              <div><strong>Theme</strong><p>Choose the surface that works best for you.</p></div>
              <div className="theme-segment">
                <button
                  aria-pressed={settings.theme === 'dark'}
                  className={settings.theme === 'dark' ? 'segment-selected' : ''}
                  onClick={() => updateSettings({ theme: 'dark' })}
                  type="button"
                ><Moon size={14} /> Dark</button>
                <button
                  aria-pressed={settings.theme === 'light'}
                  className={settings.theme === 'light' ? 'segment-selected' : ''}
                  onClick={() => updateSettings({ theme: 'light' })}
                  type="button"
                ><Sun size={14} /> Light</button>
              </div>
            </div>
            <div className="preference-row accent-row">
              <div><strong>Accent color</strong><p>Used for key actions and active states.</p></div>
              <div aria-label="Accent color" className="accent-swatches">
                {accents.map((accent) => (
                  <button
                    aria-label={`${accent.name} accent`}
                    aria-pressed={settings.accent === accent.value}
                    className={settings.accent === accent.value ? 'accent-selected' : ''}
                    key={accent.value}
                    onClick={() => updateSettings({ accent: accent.value })}
                    style={{ backgroundColor: accent.value }}
                    title={accent.name}
                    type="button"
                  >
                    {settings.accent === accent.value && <Check size={12} />}
                  </button>
                ))}
              </div>
            </div>
            <PreferenceToggle
              checked={settings.reducedMotion}
              description="Use fewer animations across the interface."
              label="Reduce motion"
              onChange={(reducedMotion) => updateSettings({ reducedMotion })}
            />
          </section>

          <section className="settings-card">
            <div className="settings-card-heading">
              <span className="settings-heading-icon settings-icon-blue"><Monitor size={17} /></span>
              <div><h2>Launcher defaults</h2><p>Default values for new Minecraft demo profiles.</p></div>
            </div>
            <div className="memory-preference">
              <div className="memory-heading">
                <div><strong>Default memory</strong><p>Can be changed for each profile.</p></div>
                <strong className="memory-value">{settings.memoryGb} GB</strong>
              </div>
              <Slider
                aria-label="Default memory"
                max={12}
                min={2}
                onValueChange={(value) => updateSettings({ memoryGb: value[0] ?? 2 })}
                step={1}
                value={[settings.memoryGb]}
              />
              <div className="slider-labels"><span>2 GB</span><span>12 GB</span></div>
            </div>
            <div className="preference-row resolution-row">
              <div><strong>Game resolution</strong><p>Initial window size for new profiles.</p></div>
              <Select
                onValueChange={(resolution) => updateSettings({ resolution })}
                value={settings.resolution}
              >
                <SelectTrigger aria-label="Game resolution" className="settings-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1280 × 720">1280 × 720</SelectItem>
                  <SelectItem value="1600 × 900">1600 × 900</SelectItem>
                  <SelectItem value="1920 × 1080">1920 × 1080</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </section>

          <section className="settings-card">
            <div className="settings-card-heading">
              <span className="settings-heading-icon settings-icon-mint"><SlidersHorizontal size={17} /></span>
              <div><h2>Startup & window</h2><p>Preview preferences for a future desktop build.</p></div>
            </div>
            <PreferenceToggle
              checked={settings.startMinimized}
              description="Open the launcher quietly in the background."
              label="Start minimized"
              onChange={(startMinimized) => updateSettings({ startMinimized })}
            />
            <PreferenceToggle
              checked={settings.closeToTray}
              description="Keep the launcher running when its window is closed."
              label="Minimize to tray"
              onChange={(closeToTray) => updateSettings({ closeToTray })}
            />
            <p className="settings-demo-note">
              These preferences are stored for the demo only. A browser window cannot start minimized or minimize to the system tray.
            </p>
          </section>
        </div>

        <aside className="settings-aside">
          <div className="settings-summary-card">
            <span className="summary-card-kicker"><span className="summary-orbit"><Monitor size={16} /></span> YOUR SETUP</span>
            <strong>VLYO, your way.</strong>
            <p>Appearance and launcher defaults are saved in this browser. Startup and tray controls are preview-only.</p>
            <div className="summary-divider" />
            <div className="summary-row"><span>Theme</span><strong>{settings.theme === 'dark' ? 'Dark' : 'Light'}</strong></div>
            <div className="summary-row"><span>Memory default</span><strong>{settings.memoryGb} GB</strong></div>
            <div className="summary-row"><span>Resolution</span><strong>{settings.resolution}</strong></div>
            <Button
              className="summary-reset"
              onClick={() => {
                updateSettings({
                  theme: 'dark',
                  accent: '#82a6d9',
                  memoryGb: 4,
                  resolution: '1600 × 900',
                  closeToTray: false,
                  startMinimized: false,
                  reducedMotion: false,
                })
                notify('Preferences reset to demo defaults.')
              }}
              size="small"
              variant="outline"
            >
              Reset preferences
            </Button>
          </div>
          <div className="independence-card">
            <span>INDEPENDENT BY DESIGN</span>
            <p>VLYO is a third-party ecosystem. Minecraft and Microsoft account services are not connected in this demo.</p>
          </div>
        </aside>
      </div>
    </div>
  )
}
