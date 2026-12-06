import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import {
  ArrowLeft,
  Check,
  Gamepad2,
  ImagePlus,
  RotateCcw,
  Save,
  UserRound,
  X,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../../components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '../../components/ui/dialog'
import { demoAvatarColors } from '../../lib/identity/identity-services'
import { useSocial } from '../../lib/social/use-social'
import type { ProfileLayout, SocialProfile, SocialProfileChanges } from '../../types/social'
import { SocialAvatar } from './social-ui'

const imageLimitBytes = 192 * 1024
const usernamePattern = /^[A-Za-z0-9._]{3,20}$/
const coverThemes: SocialProfile['coverTheme'][] = ['ridge', 'aurora', 'forest', 'arena', 'creator']

function toDraft(profile: SocialProfile): SocialProfileChanges {
  return {
    username: profile.username,
    displayName: profile.displayName,
    biography: profile.biography,
    location: profile.location ?? '',
    avatarColor: profile.avatarColor,
    avatarDataUrl: profile.avatarDataUrl,
    coverTheme: profile.coverTheme,
    coverDataUrl: profile.coverDataUrl,
    favoriteGames: profile.favoriteGames,
    favoriteGameModes: profile.favoriteGameModes,
    featuredMinecraftIdentityId: profile.featuredMinecraftIdentityId,
    featuredAchievementIds: profile.featuredAchievementIds,
    featuredCosmeticIds: profile.featuredCosmeticIds,
    featuredVideoIds: profile.featuredVideoIds,
    layout: profile.layout,
  }
}

function splitList(value: string) {
  return [...new Set(value.split(',').map((item) => item.trim()).filter(Boolean))].slice(0, 8)
}

function ImagePreviewInput({
  label,
  onChange,
  previewUrl,
}: {
  label: string
  onChange: (value: string | null) => void
  previewUrl: string | null
}) {
  const [error, setError] = useState('')

  function readFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Choose a JPEG, PNG, or WebP image.')
      return
    }
    if (file.size > imageLimitBytes) {
      setError('Keep demo images under 192 KB so they fit browser storage.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        setError('The selected image could not be previewed.')
        return
      }
      onChange(reader.result)
      setError('')
    }
    reader.onerror = () => setError('The selected image could not be read. Try another image.')
    reader.readAsDataURL(file)
  }

  return (
    <div className="social-image-input">
      {previewUrl ? (
        <div className="social-image-preview">
          <img alt={`${label} preview`} src={previewUrl} />
          <Button aria-label={`Remove ${label}`} onClick={() => onChange(null)} size="icon" title={`Remove ${label}`} variant="outline"><X size={14} /></Button>
        </div>
      ) : (
        <label className="social-image-upload">
          <ImagePlus size={16} />
          <span>Choose image</span>
          <input accept="image/jpeg,image/png,image/webp" onChange={readFile} type="file" />
        </label>
      )}
      <small>Local preview only · JPEG, PNG, or WebP · max 192 KB</small>
      {error && <span className="social-form-error" role="alert">{error}</span>}
    </div>
  )
}

function PreviewLabel({ children }: { children: ReactNode }) {
  return <span className="social-editor-preview-label">{children}</span>
}

export function ProfileEditorPage() {
  const {
    isUsernameAvailable,
    myProfile,
    persistenceError,
    resetProfile,
    updateProfile,
  } = useSocial()
  const navigate = useNavigate()
  const [edited, setEdited] = useState<{ accountId: string; changes: SocialProfileChanges } | null>(null)
  const draft = myProfile
    ? edited?.accountId === myProfile.accountId ? edited.changes : toDraft(myProfile)
    : null
  const [error, setError] = useState('')
  const [resetOpen, setResetOpen] = useState(false)
  const [usernameState, setUsernameState] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle')
  const usernameTimer = useRef<number | null>(null)

  useEffect(() => () => {
    if (usernameTimer.current !== null) window.clearTimeout(usernameTimer.current)
  }, [])

  if (!myProfile || !draft) {
    return (
      <div className="page-content social-page">
        <div className="social-empty-state"><span><UserRound size={20} /></span><strong>Preparing your VLYO profile</strong><p>Your demo profile will be ready in a moment.</p></div>
      </div>
    )
  }

  const patchDraft = (changes: Partial<SocialProfileChanges>) => {
    if (!myProfile) return
    setEdited((current) => ({
      accountId: myProfile.accountId,
      changes: {
        ...(current?.accountId === myProfile.accountId ? current.changes : toDraft(myProfile)),
        ...changes,
      },
    }))
  }

  const validateUsername = () => {
    if (!usernamePattern.test(draft.username.trim())) {
      setUsernameState('invalid')
      return
    }
    setUsernameState('checking')
    if (usernameTimer.current !== null) window.clearTimeout(usernameTimer.current)
    usernameTimer.current = window.setTimeout(() => {
      setUsernameState(isUsernameAvailable(draft.username) ? 'available' : 'taken')
    }, 360)
  }

  function updateImage(key: 'avatarDataUrl' | 'coverDataUrl', value: string | null) {
    patchDraft({ [key]: value })
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!draft) return
    try {
      const saved = updateProfile(draft)
      if (!saved) {
        setError('Your profile is updated in this session, but could not be saved to browser storage.')
        return
      }
      setError('')
      navigate('/my-profile')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Your profile could not be saved.')
    }
  }

  function reset() {
    try {
      const saved = resetProfile()
      if (!saved) {
        setError('Your profile was reset for this session, but browser storage is unavailable.')
        setResetOpen(false)
        return
      }
      setResetOpen(false)
      navigate('/my-profile')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Your demo profile could not be reset.')
      setResetOpen(false)
    }
  }

  const handleUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    event.target.value = ''
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Choose a JPEG, PNG, or WebP cover image.')
      return
    }
    if (file.size > imageLimitBytes) {
      setError('Keep cover images under 192 KB so they fit browser storage.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        setError('The cover image preview could not be read.')
        return
      }
      patchDraft({ coverDataUrl: reader.result })
      setError('')
    }
    reader.onerror = () => setError('The cover image could not be read. Try another image.')
    reader.readAsDataURL(file)
    event.target.value = ''
  }

  return (
    <div className="page-content social-page social-editor-page">
      <div className="page-heading-row social-page-heading">
        <div>
          <div className="breadcrumb"><span>VLYO SOCIAL</span><i>/</i> EDIT PROFILE</div>
          <h1>Make it yours.</h1>
          <p className="page-subtitle">A VLYO profile is your social identity. It is separate from your Minecraft username and skin.</p>
        </div>
        <Link className="social-profile-edit-link" to="/my-profile"><ArrowLeft size={14} /> Cancel and return</Link>
      </div>

      {persistenceError && <p className="social-storage-warning" role="status">Browser storage is unavailable. Changes can preview in this session but may not survive a refresh.</p>}

      <form className="social-editor-form" onSubmit={submit}>
        <section className="social-editor-preview">
          <div
            className={`social-editor-cover social-cover-${draft.coverTheme}`}
            style={draft.coverDataUrl ? { backgroundImage: `linear-gradient(90deg, rgba(10, 15, 20, .8), rgba(10, 15, 20, .12)), url("${draft.coverDataUrl}")` } : undefined}
          >
            <PreviewLabel>PROFILE COVER PREVIEW</PreviewLabel>
          </div>
          <div className="social-editor-preview-info">
            <SocialAvatar profile={{ displayName: draft.displayName, avatarColor: draft.avatarColor, avatarDataUrl: draft.avatarDataUrl }} size="large" />
            <div><strong>{draft.displayName}</strong><span>@{draft.username || 'VLYO username'}</span><small>{myProfile.membership} · DEMO TIER</small></div>
            <span className="social-editor-preview-note">VLYO identity · demo</span>
          </div>
        </section>

        <div className="social-editor-grid">
          <div className="social-editor-main">
            <section className="social-editor-section">
              <div className="social-editor-section-heading">
                <span className="social-section-icon"><UserRound size={16} /></span>
                <div><span className="social-eyebrow">YOUR IDENTITY</span><h2>Profile information</h2></div>
              </div>
              <div className="social-editor-field-grid">
                <label className="social-field">
                  <span>Display name</span>
                  <input maxLength={40} onChange={(event) => patchDraft({ displayName: event.target.value })} required value={draft.displayName} />
                </label>
                <label className="social-field">
                  <span>VLYO username</span>
                  <input
                    autoComplete="off"
                    maxLength={20}
                    onBlur={validateUsername}
                    onChange={(event) => {
                      patchDraft({ username: event.target.value })
                      if (usernameTimer.current !== null) window.clearTimeout(usernameTimer.current)
                      setUsernameState('idle')
                    }}
                    pattern="[A-Za-z0-9._]{3,20}"
                    required
                    value={draft.username}
                  />
                  <small className={`social-username-state username-${usernameState}`}>
                    {usernameState === 'checking' && 'Checking demo availability…'}
                    {usernameState === 'available' && <><Check size={11} /> Available in this demo</>}
                    {usernameState === 'taken' && 'That VLYO username is already in use.'}
                    {usernameState === 'invalid' && 'Use 3–20 letters, numbers, periods, or underscores.'}
                    {usernameState === 'idle' && 'Unique across VLYO · availability is simulated.'}
                  </small>
                </label>
                <label className="social-field social-field-full">
                  <span>Biography <small>{draft.biography.length}/240</small></span>
                  <textarea maxLength={240} onChange={(event) => patchDraft({ biography: event.target.value })} rows={3} value={draft.biography} />
                </label>
                <label className="social-field">
                  <span>Location <small>Optional</small></span>
                  <input maxLength={64} onChange={(event) => patchDraft({ location: event.target.value })} placeholder="A broad region, if you choose" value={draft.location} />
                </label>
                <label className="social-field">
                  <span>Profile layout</span>
                  <select onChange={(event) => patchDraft({ layout: event.target.value as ProfileLayout })} value={draft.layout}>
                    <option value="balanced">Balanced</option>
                    <option value="showcase">Creator showcase</option>
                    <option value="compact">Compact identity</option>
                  </select>
                </label>
              </div>
            </section>

            <section className="social-editor-section">
              <div className="social-editor-section-heading">
                <span className="social-section-icon"><ImagePlus size={16} /></span>
                <div><span className="social-eyebrow">PROFILE APPEARANCE</span><h2>Picture and cover</h2></div>
              </div>
              <div className="social-editor-image-grid">
                <div>
                  <label className="social-editor-label">Profile picture</label>
                  <ImagePreviewInput label="profile picture" onChange={(value) => updateImage('avatarDataUrl', value)} previewUrl={draft.avatarDataUrl} />
                  <div className="social-avatar-color-picker">
                    <span>Fallback color</span>
                    {demoAvatarColors.map((color) => (
                      <button
                        aria-label={`Use profile color ${color}`}
                        aria-pressed={draft.avatarColor === color}
                        key={color}
                        onClick={() => patchDraft({ avatarColor: color })}
                        style={{ backgroundColor: color }}
                        type="button"
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <label className="social-editor-label">Cover artwork</label>
                  <div className={`social-cover-picker-preview social-cover-${draft.coverTheme}`} style={draft.coverDataUrl ? { backgroundImage: `url("${draft.coverDataUrl}")` } : undefined}>
                    <span>VLYO PROFILE COVER</span>
                  </div>
                  <label className="social-image-upload social-cover-upload">
                    <ImagePlus size={14} /><span>Choose cover image</span>
                    <input accept="image/jpeg,image/png,image/webp" onChange={handleUpload} type="file" />
                  </label>
                  <label className="social-field">
                    <span>Cover theme</span>
                    <select onChange={(event) => patchDraft({ coverTheme: event.target.value as SocialProfile['coverTheme'] })} value={draft.coverTheme}>
                      {coverThemes.map((theme) => <option key={theme} value={theme}>{theme[0].toUpperCase() + theme.slice(1)}</option>)}
                    </select>
                  </label>
                  {draft.coverDataUrl && <Button onClick={() => patchDraft({ coverDataUrl: null })} size="small" variant="outline"><X size={12} /> Remove cover image</Button>}
                </div>
              </div>
            </section>

            <section className="social-editor-section">
              <div className="social-editor-section-heading">
                <span className="social-section-icon"><Gamepad2 size={16} /></span>
                <div><span className="social-eyebrow">PLAYER INTERESTS</span><h2>What you enjoy</h2></div>
              </div>
              <div className="social-editor-field-grid">
                <label className="social-field">
                  <span>Favorite games</span>
                  <input onChange={(event) => patchDraft({ favoriteGames: splitList(event.target.value) })} placeholder="Minecraft, Terraria" value={draft.favoriteGames.join(', ')} />
                  <small>Separate up to eight games with commas.</small>
                </label>
                <label className="social-field">
                  <span>Favorite game modes</span>
                  <input onChange={(event) => patchDraft({ favoriteGameModes: splitList(event.target.value) })} placeholder="Survival, Creative" value={draft.favoriteGameModes.join(', ')} />
                  <small>Separate up to eight modes with commas.</small>
                </label>
              </div>
            </section>

            <section className="social-editor-section">
              <div className="social-editor-section-heading">
                <span className="social-section-icon"><Check size={16} /></span>
                <div><span className="social-eyebrow">PROFILE SHOWCASE</span><h2>Choose what to feature</h2></div>
              </div>
              <label className="social-field">
                <span>Featured Minecraft identity</span>
                <select
                  onChange={(event) => patchDraft({ featuredMinecraftIdentityId: event.target.value || null })}
                  value={draft.featuredMinecraftIdentityId ?? ''}
                >
                  <option value="">No featured identity</option>
                  {myProfile.minecraftIdentities.map((identity) => (
                    <option key={identity.id} value={identity.id}>
                      {identity.username} · {identity.accountType === 'offline' ? 'OFFLINE' : 'MICROSOFT DEMO'}
                    </option>
                  ))}
                </select>
                <small>VLYO username and Minecraft username are separate identities.</small>
              </label>
              <div className="social-editor-choice-grid">
                <fieldset className="social-choice-fieldset">
                  <legend>Featured achievements <small>up to 3</small></legend>
                  {myProfile.achievements.length
                    ? myProfile.achievements.map((item) => (
                      <label key={item.id}><input checked={draft.featuredAchievementIds.includes(item.id)} onChange={(event) => patchDraft({ featuredAchievementIds: event.target.checked ? [...draft.featuredAchievementIds, item.id].slice(-3) : draft.featuredAchievementIds.filter((id) => id !== item.id) })} type="checkbox" /><span>{item.name}</span></label>
                    ))
                    : <small>No sample achievements available.</small>}
                </fieldset>
                <fieldset className="social-choice-fieldset">
                  <legend>Featured owned cosmetics <small>up to 3</small></legend>
                  {myProfile.cosmetics.filter((item) => item.owned).length
                    ? myProfile.cosmetics.filter((item) => item.owned).map((item) => (
                      <label key={item.id}><input checked={draft.featuredCosmeticIds.includes(item.id)} onChange={(event) => patchDraft({ featuredCosmeticIds: event.target.checked ? [...draft.featuredCosmeticIds, item.id].slice(-3) : draft.featuredCosmeticIds.filter((id) => id !== item.id) })} type="checkbox" /><span>{item.name}</span></label>
                    ))
                    : <small>No owned demo cosmetics available.</small>}
                </fieldset>
                <fieldset className="social-choice-fieldset">
                  <legend>Featured video previews <small>up to 3</small></legend>
                  {myProfile.videos.length
                    ? myProfile.videos.map((item) => (
                      <label key={item.id}><input checked={draft.featuredVideoIds.includes(item.id)} onChange={(event) => patchDraft({ featuredVideoIds: event.target.checked ? [...draft.featuredVideoIds, item.id].slice(-3) : draft.featuredVideoIds.filter((id) => id !== item.id) })} type="checkbox" /><span>{item.title}</span></label>
                    ))
                    : <small>No sample videos available.</small>}
                </fieldset>
              </div>
              <p className="social-inline-note">Membership customization and individually owned Shop cosmetics are separate. No membership or cosmetic purchase is processed here.</p>
            </section>
          </div>

          <aside className="social-editor-aside">
            <section className="social-editor-aside-card">
              <span className="social-eyebrow">MEMBERSHIP IDENTITY</span>
              <strong>{myProfile.membership} <small>DEMO TIER</small></strong>
              <p>{myProfile.membership === 'Private+' ? 'Exclusive profile identity and frame preview.' : myProfile.membership === 'Private' ? 'Premium profile customization preview.' : myProfile.membership === 'Studio' ? 'Advanced profile customization preview.' : 'Basic profile identity preview.'}</p>
              <small>Membership features do not grant ownership of VLYO Shop cosmetics. No payment or entitlement is connected.</small>
            </section>
            <section className="social-editor-aside-card">
              <span className="social-eyebrow">ACCOUNT SAFETY</span>
              <strong>Only share what you choose.</strong>
              <p>Your VLYO profile picture is not your Minecraft skin. Private account details and email remain hidden.</p>
              <Link to="/profile/privacy">Review privacy settings <ArrowLeft size={13} /></Link>
            </section>
            <section className="social-editor-aside-card social-editor-local-card">
              <span className="social-eyebrow">LOCAL DEMO</span>
              <strong>Preview before you save.</strong>
              <p>Changes are stored only in this browser. Images are limited to 192 KB each.</p>
              <PreviewLabel>NO LIVE SOCIAL SERVICE</PreviewLabel>
            </section>
          </aside>
        </div>

        {error && <p className="social-form-error social-editor-error" role="alert">{error}</p>}
        <div className="social-editor-footer">
          <Button onClick={() => setResetOpen(true)} variant="outline"><RotateCcw size={14} /> Reset profile</Button>
          <div>
            <Button onClick={() => navigate('/my-profile')} variant="outline">Cancel</Button>
            <Button type="submit" variant="primary"><Save size={14} /> Save profile</Button>
          </div>
        </div>
      </form>

      <Dialog onOpenChange={setResetOpen} open={resetOpen}>
        <DialogContent aria-describedby="profile-reset-description" className="social-dialog">
          <div className="social-dialog-heading">
            <span className="social-dialog-icon"><RotateCcw size={16} /></span>
            <div>
              <DialogTitle>Reset your demo profile?</DialogTitle>
              <DialogDescription id="profile-reset-description">This restores the sample profile appearance and default privacy choices for this browser. Minecraft identities are not deleted.</DialogDescription>
            </div>
          </div>
          <div className="social-dialog-actions">
            <Button onClick={() => setResetOpen(false)} variant="outline">Keep editing</Button>
            <Button onClick={reset} variant="primary">Reset profile</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
