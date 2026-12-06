import { useState, type FormEvent } from 'react'
import { Check, Gamepad2, Info, ShieldCheck, UserRound } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '../../components/ui/dialog'
import { Button } from '../../components/ui/button'
import { demoAvatarColors, IdentityServiceError } from '../../lib/identity/identity-services'
import { useIdentity } from '../../lib/identity/use-identity'
import { useDemo } from '../../lib/use-demo'
import type { ModLoader } from '../../types/domain'
import type { PlayerProfile } from '../../types/identity'
import { PlayerAvatar } from './player-avatar'

const versions = ['1.21.1', '1.21', '1.20.4', '1.19.4', '1.8.9']
const loaders: ModLoader[] = ['Vanilla', 'Fabric', 'Forge', 'NeoForge']
const resolutions = ['1280 × 720', '1600 × 900', '1920 × 1080']

export function PlayerProfileDialog({
  open,
  onOpenChange,
  profile,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  profile?: PlayerProfile | null
}) {
  const { createOfflineProfile, updatePlayerProfile } = useIdentity()
  const { settings } = useDemo()
  const [username, setUsername] = useState(profile?.username ?? '')
  const [displayName, setDisplayName] = useState(profile?.displayName ?? '')
  const [avatarColor, setAvatarColor] = useState(profile?.avatarColor ?? demoAvatarColors[0])
  const [favoriteVersion, setFavoriteVersion] = useState(profile?.favoriteVersion ?? versions[0])
  const [preferredModloader, setPreferredModloader] = useState<ModLoader>(
    profile?.preferredModloader ?? 'Vanilla',
  )
  const [resolution, setResolution] = useState(
    profile?.preferredGameSettings.resolution ?? settings.resolution,
  )
  const [memoryGb, setMemoryGb] = useState(
    profile?.preferredGameSettings.memoryGb ?? settings.memoryGb,
  )
  const [fullscreen, setFullscreen] = useState(
    profile?.preferredGameSettings.fullscreen ?? false,
  )
  const [error, setError] = useState('')

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    if (displayName.trim().length < 2) {
      setError('Display name must be at least 2 characters.')
      return
    }
    try {
      const input = {
        username: profile?.accountType === 'microsoft' ? profile.username : username.trim(),
        displayName: displayName.trim(),
        avatarColor,
        favoriteVersion,
        preferredModloader,
        preferredGameSettings: { resolution, memoryGb, fullscreen },
      }
      if (profile) {
        updatePlayerProfile(profile.id, input)
      } else {
        createOfflineProfile(input)
      }
      onOpenChange(false)
    } catch (reason) {
      setError(reason instanceof IdentityServiceError || reason instanceof Error
        ? reason.message
        : 'The profile could not be saved.')
    }
  }

  const previewProfile = {
    username: profile?.username ?? (username || 'Player'),
    displayName: displayName || username || 'Player',
    avatarColor,
  }
  const accountType = profile?.accountType ?? 'offline'

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="identity-dialog">
        <div className="identity-dialog-heading">
          <span className="identity-dialog-icon"><UserRound size={17} /></span>
          <div>
            <DialogTitle className="dialog-title">
              {profile ? 'Edit player profile' : 'Create offline profile'}
            </DialogTitle>
            <DialogDescription className="dialog-description">
              {profile
                ? 'Customize this Minecraft player identity. VLYO account details stay separate.'
                : 'Add a local player identity to your VLYO account. No Minecraft sign-in is used.'}
            </DialogDescription>
          </div>
        </div>

        <div className="player-profile-preview">
          <PlayerAvatar large profile={previewProfile} />
          <div>
            <span className="identity-eyebrow">
              {accountType === 'microsoft' ? 'SKIN PREVIEW · MICROSOFT DEMO' : 'SKIN PREVIEW · LOCAL PLACEHOLDER'}
            </span>
            <strong>{displayName || username || 'Your player'}</strong>
            <span>{username ? `@${username}` : 'Choose a username to preview'}</span>
          </div>
          <span className={`account-type-badge account-type-${accountType}`}>
            {accountType === 'microsoft' ? 'MICROSOFT · DEMO' : 'OFFLINE'}
          </span>
        </div>

        <form className="identity-form" onSubmit={submit}>
          <div className="identity-field-grid">
            <label className="identity-field">
              <span>Minecraft username</span>
              <input
                autoComplete="off"
                autoFocus={!profile}
                className="text-input"
                disabled={profile?.accountType === 'microsoft'}
                maxLength={16}
                onChange={(event) => setUsername(event.target.value)}
                pattern="[A-Za-z0-9_]{3,16}"
                placeholder="Player_name"
                required={!profile || profile.accountType === 'offline'}
                value={profile?.accountType === 'microsoft' ? profile.username : username}
              />
              <small>3–16 letters, numbers, or underscores.</small>
            </label>
            <label className="identity-field">
              <span>VLYO display name</span>
              <input
                autoComplete="off"
                className="text-input"
                maxLength={24}
                onChange={(event) => setDisplayName(event.target.value)}
                placeholder="A name for this profile"
                required
                value={displayName}
              />
              <small>Separate from your VLYO account name.</small>
            </label>
          </div>

          <div className="identity-field">
            <span>Profile appearance</span>
            <div aria-label="Player appearance color" className="identity-color-options">
              {demoAvatarColors.map((color, index) => (
                <button
                  aria-label={`Player appearance ${index + 1}`}
                  aria-pressed={avatarColor === color}
                  className={avatarColor === color ? 'identity-color-selected' : ''}
                  key={color}
                  onClick={() => setAvatarColor(color)}
                  style={{ backgroundColor: color }}
                  title={`Appearance ${index + 1}`}
                  type="button"
                >
                  {avatarColor === color && <Check size={13} />}
                </button>
              ))}
            </div>
            <small>A visual placeholder only; no Minecraft skin is uploaded or changed.</small>
          </div>

          <div className="identity-field-grid">
            <label className="identity-field">
              <span>Favourite version</span>
              <select className="text-input identity-select" onChange={(event) => setFavoriteVersion(event.target.value)} value={favoriteVersion}>
                {versions.map((version) => <option key={version} value={version}>{version}</option>)}
              </select>
            </label>
            <label className="identity-field">
              <span>Preferred modloader</span>
              <select className="text-input identity-select" onChange={(event) => setPreferredModloader(event.target.value as ModLoader)} value={preferredModloader}>
                {loaders.map((loader) => <option key={loader} value={loader}>{loader}</option>)}
              </select>
            </label>
          </div>

          <div className="identity-field-grid identity-settings-grid">
            <label className="identity-field">
              <span>Preferred resolution</span>
              <select className="text-input identity-select" onChange={(event) => setResolution(event.target.value)} value={resolution}>
                {resolutions.map((size) => <option key={size} value={size}>{size}</option>)}
              </select>
            </label>
            <label className="identity-field">
              <span>Memory allocation</span>
              <select className="text-input identity-select" onChange={(event) => setMemoryGb(Number(event.target.value))} value={memoryGb}>
                {Array.from({ length: 11 }, (_, index) => index + 2).map((amount) => (
                  <option key={amount} value={amount}>{amount} GB</option>
                ))}
              </select>
            </label>
          </div>
          <label className="identity-inline-check">
            <input checked={fullscreen} onChange={(event) => setFullscreen(event.target.checked)} type="checkbox" />
            Start this player in fullscreen
          </label>

          {!profile && (
            <div className="identity-information">
              <Info size={14} />
              <span>Offline profiles do not authenticate Minecraft ownership and cannot join servers requiring an authenticated Microsoft account.</span>
            </div>
          )}
          {profile?.accountType === 'microsoft' && (
            <div className="identity-information">
              <ShieldCheck size={14} />
              <span>Account link and game ownership are not verified in this demonstration.</span>
            </div>
          )}
          {error && <p className="identity-form-error" role="alert">{error}</p>}
          <div className="identity-dialog-actions">
            <Button onClick={() => onOpenChange(false)} variant="outline">Cancel</Button>
            <Button type="submit" variant="primary">
              <Gamepad2 size={15} /> {profile ? 'Save profile' : 'Create offline profile'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
