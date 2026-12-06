import { useState, type FormEvent } from 'react'
import { Check, Cpu, Info, Plus } from 'lucide-react'
import { Button } from '../../components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '../../components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select'
import { Slider } from '../../components/ui/slider'
import { loaderVersions, minecraftVersions, modLoaders } from '../../data/launcher'
import { useDemo } from '../../lib/use-demo'
import type { ModLoader } from '../../types/domain'

export function InstallationDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { addInstallation, settings } = useDemo()
  const [name, setName] = useState('')
  const [version, setVersion] = useState('1.21.1')
  const [loader, setLoader] = useState<ModLoader>('Vanilla')
  const [memory, setMemory] = useState(settings.memoryGb)

  function createProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const cleanName = name.trim()
    if (!cleanName) return
    addInstallation({
      name: cleanName,
      version,
      loader,
      loaderVersion: loaderVersions[loader],
      memoryGb: memory,
    })
    setName('')
    setVersion('1.21.1')
    setLoader('Vanilla')
    setMemory(settings.memoryGb)
    onOpenChange(false)
  }

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent aria-describedby="installation-dialog-description" className="installation-dialog">
        <div className="dialog-heading">
          <div className="dialog-icon"><Plus size={19} /></div>
          <div>
            <DialogTitle className="dialog-title">Create installation</DialogTitle>
            <DialogDescription className="dialog-description" id="installation-dialog-description">
              Set up a local demo profile. No game files will be downloaded.
            </DialogDescription>
          </div>
        </div>
        <form className="installation-form" onSubmit={createProfile}>
          <label className="field-label" htmlFor="installation-name">Profile name</label>
          <input
            autoFocus
            className="text-input"
            id="installation-name"
            maxLength={36}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Builders’ world"
            value={name}
          />

          <div className="field-grid">
            <div className="field-stack">
              <label className="field-label" htmlFor="minecraft-version">Minecraft version</label>
              <Select onValueChange={setVersion} value={version}>
                <SelectTrigger aria-label="Minecraft version" id="minecraft-version">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {minecraftVersions.map((item) => (
                    <SelectItem key={item} value={item}>{item}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="field-stack">
              <label className="field-label" htmlFor="mod-loader">Mod loader</label>
              <Select onValueChange={(value) => setLoader(value as ModLoader)} value={loader}>
                <SelectTrigger aria-label="Mod loader" id="mod-loader">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {modLoaders.map((item) => (
                    <SelectItem key={item} value={item}>{item}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="memory-field">
            <div className="memory-heading">
              <label className="field-label"><Cpu size={14} /> Memory allocation</label>
              <strong>{memory} GB</strong>
            </div>
            <Slider
              aria-label="Memory allocation"
              max={12}
              min={2}
              onValueChange={(value) => setMemory(value[0] ?? 2)}
              step={1}
              value={[memory]}
            />
            <div className="slider-labels"><span>2 GB</span><span>12 GB</span></div>
          </div>

          <div className="dialog-footnote">
            <Info className="info-dot" size={14} />
            <span>Profile details are saved in this browser for the demo only. No game files are downloaded.</span>
          </div>
          <div className="dialog-actions">
            <Button onClick={() => onOpenChange(false)} variant="ghost">Cancel</Button>
            <Button disabled={!name.trim()} type="submit" variant="primary">
              <Check size={15} /> Create profile
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
