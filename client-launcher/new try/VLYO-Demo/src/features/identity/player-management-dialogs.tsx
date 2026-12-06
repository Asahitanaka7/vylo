import { useState, type FormEvent } from 'react'
import { AlertTriangle, Info, LoaderCircle, ShieldCheck, Unlink } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '../../components/ui/dialog'
import { Button } from '../../components/ui/button'
import { IdentityServiceError } from '../../lib/identity/identity-services'
import { useIdentity } from '../../lib/identity/use-identity'
import type { PlayerProfile } from '../../types/identity'

export function MicrosoftConnectDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { connectMicrosoftAccount } = useIdentity()
  const [username, setUsername] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    void connectMicrosoftAccount(username)
      .then(() => {
        setUsername('')
        onOpenChange(false)
      })
      .catch((reason: unknown) => {
        setError(reason instanceof IdentityServiceError || reason instanceof Error
          ? reason.message
          : 'The demo could not create a mock player link.')
      })
      .finally(() => setBusy(false))
  }

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="identity-dialog">
        <div className="identity-dialog-heading">
          <span className="identity-dialog-icon microsoft-icon">M</span>
          <div>
            <DialogTitle className="dialog-title">Connect Microsoft Minecraft account</DialogTitle>
            <DialogDescription className="dialog-description">
              Preview how a Microsoft-linked Minecraft Java player will appear in VLYO.
            </DialogDescription>
          </div>
        </div>
        <div className="identity-provider-notice">
          <ShieldCheck size={17} />
          <div>
            <strong>Demonstration connection only</strong>
            <p>No Microsoft sign-in, OAuth, ownership, or entitlement checks are performed. Never enter a Microsoft password here.</p>
          </div>
        </div>
        <form className="identity-form" onSubmit={submit}>
          <label className="identity-field">
            <span>Minecraft Java username</span>
            <input
              autoComplete="off"
              autoFocus
              className="text-input"
              maxLength={16}
              onChange={(event) => setUsername(event.target.value)}
              pattern="[A-Za-z0-9_]{3,16}"
              placeholder="YourMinecraftName"
              required
              value={username}
            />
            <small>3–16 letters, numbers, or underscores. This name is demo profile data only.</small>
          </label>
          <div className="identity-information">
            <Info size={14} />
            <span>A synthetic UUID and local skin placeholder will be created. Neither proves account ownership.</span>
          </div>
          {error && <p className="identity-form-error" role="alert">{error}</p>}
          <div className="identity-dialog-actions">
            <Button disabled={busy} onClick={() => onOpenChange(false)} variant="outline">Cancel</Button>
            <Button disabled={busy} type="submit" variant="primary">
              {busy ? <LoaderCircle className="identity-spinner" size={15} /> : <ShieldCheck size={15} />}
              {busy ? 'Simulating connection…' : 'Connect demo account'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function RemovePlayerProfileDialog({
  onOpenChange,
  onRemove,
  open,
  profile,
}: {
  onOpenChange: (open: boolean) => void
  onRemove: (profileId: string) => void
  open: boolean
  profile: PlayerProfile | null
}) {
  const [error, setError] = useState('')
  if (!profile) return null

  const remove = () => {
    setError('')
    try {
      onRemove(profile.id)
      onOpenChange(false)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The profile could not be removed.')
    }
  }

  const microsoft = profile.accountType === 'microsoft'
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="identity-dialog identity-confirm-dialog">
        <div className="identity-dialog-heading">
          <span className="identity-dialog-icon identity-danger-icon">
            {microsoft ? <Unlink size={17} /> : <AlertTriangle size={17} />}
          </span>
          <div>
            <DialogTitle className="dialog-title">
              {microsoft ? 'Disconnect demo account?' : 'Delete offline profile?'}
            </DialogTitle>
            <DialogDescription className="dialog-description">
              {microsoft
                ? `Remove ${profile.username} from this browser's mock-linked player list. No Microsoft account will be contacted.`
                : `Remove ${profile.username} and its local demo profile details from this browser?`}
            </DialogDescription>
          </div>
        </div>
        <div className="identity-removal-preview">
          <span className="identity-removal-avatar">{profile.username.slice(0, 1).toUpperCase()}</span>
          <span><strong>{profile.displayName}</strong><small>{profile.username} · {microsoft ? 'Microsoft demo' : 'OFFLINE'}</small></span>
        </div>
        {error && <p className="identity-form-error" role="alert">{error}</p>}
        <div className="identity-dialog-actions">
          <Button onClick={() => onOpenChange(false)} variant="outline">Keep profile</Button>
          <Button className="identity-danger-button" onClick={remove} variant="secondary">
            {microsoft ? 'Disconnect demo link' : 'Delete offline profile'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
