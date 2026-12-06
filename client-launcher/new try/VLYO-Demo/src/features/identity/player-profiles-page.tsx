import { useMemo, useState } from 'react'
import {
  ArrowUpRight,
  Check,
  Clock3,
  Fingerprint,
  Gamepad2,
  Info,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  UserRoundPlus,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../../components/ui/button'
import { useIdentity } from '../../lib/identity/use-identity'
import type { PlayerProfile } from '../../types/identity'
import { MicrosoftConnectDialog, RemovePlayerProfileDialog } from './player-management-dialogs'
import { PlayerAvatar } from './player-avatar'
import { PlayerProfileDialog } from './profile-dialog'

function formatPlaytime(minutes: number) {
  if (minutes < 1) return 'No playtime yet'
  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60
  if (hours === 0) return `${remainingMinutes}m`
  return remainingMinutes === 0 ? `${hours}h` : `${hours}h ${remainingMinutes}m`
}

function formatDate(value: string | null) {
  if (!value) return 'Not played yet'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Not available'
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date)
}

function PlayerProfileCard({
  active,
  onDelete,
  onEdit,
  onSelect,
  profile,
}: {
  active: boolean
  onDelete: (profile: PlayerProfile) => void
  onEdit: (profile: PlayerProfile) => void
  onSelect: (profile: PlayerProfile) => void
  profile: PlayerProfile
}) {
  const isMicrosoft = profile.accountType === 'microsoft'
  const settings = profile.preferredGameSettings

  return (
    <article className={`player-profile-card${active ? ' player-profile-card-active' : ''}`}>
      <div className="player-profile-card-top">
        <PlayerAvatar large profile={profile} />
        <div className="player-profile-card-heading">
          <div className="player-profile-name-row">
            <h2>{profile.displayName}</h2>
            {active && <span className="player-active-label"><Check size={11} /> ACTIVE</span>}
          </div>
          <span className="player-username">@{profile.username}</span>
          <span className={`account-type-badge ${isMicrosoft ? 'account-type-microsoft' : 'account-type-offline'}`}>
            {isMicrosoft ? 'MICROSOFT · DEMO LINK' : 'OFFLINE PROFILE'}
          </span>
        </div>
      </div>

      <div className="player-profile-details">
        <div><span>Favourite version</span><strong>{profile.favoriteVersion} · {profile.preferredModloader}</strong></div>
        <div><span>Last played</span><strong>{formatDate(profile.lastPlayedAt)}</strong></div>
        <div><span>Playtime</span><strong>{formatPlaytime(profile.totalPlaytimeMinutes)} <small>DEMO</small></strong></div>
        <div><span>Created</span><strong>{formatDate(profile.createdAt)}</strong></div>
        <div><span>Game settings</span><strong>{settings.resolution} · {settings.memoryGb} GB{settings.fullscreen ? ' · Fullscreen' : ''}</strong></div>
        <div>
          <span>Minecraft UUID · DEMO</span>
          <strong className="player-uuid">
            {profile.uuid ?? 'Unavailable for offline identity'}
          </strong>
        </div>
      </div>

      <div className="player-profile-card-actions">
        <Button
          aria-pressed={active}
          className="player-select-button"
          disabled={active}
          onClick={() => onSelect(profile)}
          size="small"
          variant={active ? 'subtle' : 'primary'}
        >
          {active ? <><Check size={14} /> Active player</> : <><Gamepad2 size={14} /> Set active</>}
        </Button>
        <Button aria-label={`Edit ${profile.username}`} onClick={() => onEdit(profile)} size="icon" title="Edit profile" variant="outline">
          <Pencil size={14} />
        </Button>
        <Button
          aria-label={isMicrosoft ? `Disconnect ${profile.username}` : `Delete ${profile.username}`}
          onClick={() => onDelete(profile)}
          size="icon"
          title={isMicrosoft ? 'Disconnect demo account' : 'Delete offline profile'}
          variant="outline"
        >
          <Trash2 size={14} />
        </Button>
      </div>
    </article>
  )
}

export function PlayerProfilesPage() {
  const {
    account,
    activePlayer,
    deletePlayerProfile,
    persistenceError,
    playerProfiles,
    selectPlayer,
  } = useIdentity()
  const [createOpen, setCreateOpen] = useState(false)
  const [editing, setEditing] = useState<PlayerProfile | null>(null)
  const [removing, setRemoving] = useState<PlayerProfile | null>(null)
  const [connectOpen, setConnectOpen] = useState(false)
  const totalPlaytime = useMemo(
    () => formatPlaytime(playerProfiles.reduce((total, profile) => total + profile.totalPlaytimeMinutes, 0)),
    [playerProfiles],
  )

  return (
    <div className="page-content identity-page player-profiles-page">
      <div className="page-heading-row">
        <div>
          <div className="breadcrumb"><span>IDENTITY</span><i>/</i> PLAYER PROFILES</div>
          <h1>My player profiles</h1>
          <p className="page-subtitle">Minecraft identities belong to your VLYO account, not the other way around.</p>
        </div>
        <div className="identity-heading-actions">
          <Button onClick={() => setConnectOpen(true)} variant="outline"><ShieldCheck size={15} /> Connect Microsoft</Button>
          <Button onClick={() => setCreateOpen(true)} variant="primary"><Plus size={16} /> Offline profile</Button>
        </div>
      </div>

      {persistenceError && <p className="identity-storage-warning" role="status">Browser storage is unavailable. Identity changes may not survive a refresh.</p>}

      <section aria-label="VLYO account and player profile summary" className="identity-context-strip">
        <span className="identity-context-icon"><UserRoundPlus size={17} /></span>
        <div className="identity-context-account">
          <small>ONE VLYO ACCOUNT</small>
          <strong>{account?.displayName ?? 'VLYO account'}</strong>
          <span>{account?.email ?? ''}</span>
        </div>
        <span className="identity-context-link" aria-hidden="true"><ArrowUpRight size={15} /></span>
        <div className="identity-context-player">
          <small>ACTIVE MINECRAFT PLAYER</small>
          <strong>{activePlayer?.username ?? 'No player selected'}</strong>
          <span>{activePlayer?.accountType === 'microsoft' ? 'Microsoft demo link' : activePlayer ? 'Offline profile' : 'Create or connect a profile'}</span>
        </div>
        <div className="identity-context-stats">
          <span><Fingerprint size={14} /> {playerProfiles.length} player identities</span>
          <span><Clock3 size={14} /> {totalPlaytime} demo playtime</span>
        </div>
      </section>

      <div className="identity-section-header">
        <div>
          <span className="identity-eyebrow">PERSONAL GAME IDENTITIES</span>
          <h2>Your Minecraft players</h2>
        </div>
        <Link className="identity-text-link" to="/accounts">Account connections <ArrowUpRight size={14} /></Link>
      </div>

      {playerProfiles.length > 0 ? (
        <div className="player-profile-grid">
          {playerProfiles.map((profile) => (
            <PlayerProfileCard
              active={activePlayer?.id === profile.id}
              key={profile.id}
              onDelete={setRemoving}
              onEdit={setEditing}
              onSelect={(selected) => selectPlayer(selected.id)}
              profile={profile}
            />
          ))}
          <button className="player-profile-add-card" onClick={() => setCreateOpen(true)} type="button">
            <span className="player-profile-add-icon"><Plus size={18} /></span>
            <strong>Add an offline player</strong>
            <span>Create a separate local identity and profile settings.</span>
          </button>
        </div>
      ) : (
        <div className="identity-empty-state">
          <span><Gamepad2 size={21} /></span>
          <h2>No Minecraft player profiles yet</h2>
          <p>Create an offline identity or connect a Microsoft account demo to get started.</p>
          <div><Button onClick={() => setCreateOpen(true)} variant="primary"><Plus size={15} /> Create offline profile</Button><Button onClick={() => setConnectOpen(true)} variant="outline">Connect Microsoft</Button></div>
        </div>
      )}

      <div className="identity-disclaimer">
        <InfoIcon />
        <p><strong>Offline profiles are not official Minecraft accounts.</strong> They do not authenticate ownership and cannot join servers requiring an authenticated Microsoft account. Microsoft connections and play statistics in this demo are unverified mock data.</p>
      </div>

      {createOpen && <PlayerProfileDialog key="new-offline-profile" onOpenChange={setCreateOpen} open />}
      {editing && (
        <PlayerProfileDialog
          key={editing.id}
          onOpenChange={(open) => {
            if (!open) setEditing(null)
          }}
          open
          profile={editing}
        />
      )}
      <RemovePlayerProfileDialog
        onOpenChange={(open) => {
          if (!open) setRemoving(null)
        }}
        onRemove={deletePlayerProfile}
        open={Boolean(removing)}
        profile={removing}
      />
      <MicrosoftConnectDialog onOpenChange={setConnectOpen} open={connectOpen} />
    </div>
  )
}

function InfoIcon() {
  return <Info aria-hidden="true" size={15} />
}
