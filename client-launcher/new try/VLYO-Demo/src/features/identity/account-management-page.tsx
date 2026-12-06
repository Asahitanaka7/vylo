import { useState } from 'react'
import {
  ArrowUpRight,
  Check,
  Fingerprint,
  Info,
  Plus,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../../components/ui/button'
import { useIdentity } from '../../lib/identity/use-identity'
import type { PlayerProfile } from '../../types/identity'
import { MicrosoftConnectDialog, RemovePlayerProfileDialog } from './player-management-dialogs'
import { PlayerAvatar } from './player-avatar'
import { PlayerProfileDialog } from './profile-dialog'

function ConnectionRow({
  active,
  onRemove,
  onSelect,
  profile,
}: {
  active: boolean
  onRemove: (profile: PlayerProfile) => void
  onSelect: (profile: PlayerProfile) => void
  profile: PlayerProfile
}) {
  const isMicrosoft = profile.accountType === 'microsoft'
  return (
    <div className="connection-player-row">
      <PlayerAvatar profile={profile} />
      <div className="connection-player-copy">
        <strong>{profile.displayName}</strong>
        <span>@{profile.username} · {isMicrosoft ? 'Microsoft demo link' : 'OFFLINE'}</span>
      </div>
      {active ? (
        <span className="player-active-label"><Check size={11} /> ACTIVE</span>
      ) : (
        <Button onClick={() => onSelect(profile)} size="small" variant="outline">Switch to player</Button>
      )}
      <Button
        aria-label={isMicrosoft ? `Disconnect ${profile.username}` : `Delete ${profile.username}`}
        onClick={() => onRemove(profile)}
        size="small"
        variant="ghost"
      >
        {isMicrosoft ? 'Disconnect' : 'Remove'}
      </Button>
    </div>
  )
}

export function AccountManagementPage() {
  const {
    account,
    activePlayer,
    deletePlayerProfile,
    persistenceError,
    playerProfiles,
    selectPlayer,
  } = useIdentity()
  const [connectOpen, setConnectOpen] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [removing, setRemoving] = useState<PlayerProfile | null>(null)
  const microsoftProfiles = playerProfiles.filter((profile) => profile.accountType === 'microsoft')
  const offlineProfiles = playerProfiles.filter((profile) => profile.accountType === 'offline')

  return (
    <div className="page-content identity-page account-management-page">
      <div className="page-heading-row">
        <div>
          <div className="breadcrumb"><span>IDENTITY</span><i>/</i> ACCOUNT MANAGEMENT</div>
          <h1>Minecraft accounts</h1>
          <p className="page-subtitle">Connect game identities to your VLYO account. Each player stays separate.</p>
        </div>
        <Link className="identity-text-link account-page-link" to="/profiles">My player profiles <ArrowUpRight size={14} /></Link>
      </div>

      {persistenceError && <p className="identity-storage-warning" role="status">Browser storage is unavailable. Identity changes may not survive a refresh.</p>}

      <section className="minecraft-account-banner">
        <span className="identity-context-icon"><UserRound size={17} /></span>
        <div>
          <span className="identity-eyebrow">YOUR VLYO ACCOUNT</span>
          <strong>{account?.displayName}</strong>
          <small>{account?.email} · owns these player identities</small>
        </div>
        <span className="minecraft-account-banner-spacer" />
        <span className="minecraft-profile-count"><Fingerprint size={14} /> {playerProfiles.length} player profiles</span>
      </section>

      <div className="minecraft-account-method-grid">
        <section className="minecraft-account-method">
          <div className="minecraft-method-heading">
            <span className="microsoft-mark">M</span>
            <div><h2>Microsoft Minecraft account</h2><p>Official Minecraft Java identities</p></div>
            <span className="minecraft-method-count">{microsoftProfiles.length} LINKED</span>
          </div>
          <p className="minecraft-method-description">Preview a Microsoft-linked player profile. In this demo, sign-in and Minecraft ownership are not verified.</p>
          <div className="minecraft-method-footer">
            <span><ShieldCheck size={14} /> No password requested or stored</span>
            <Button onClick={() => setConnectOpen(true)} size="small" variant="outline"><Plus size={14} /> Connect demo account</Button>
          </div>
          {microsoftProfiles.length > 0 && (
            <div className="connection-player-list">
              {microsoftProfiles.map((profile) => (
                <ConnectionRow
                  active={activePlayer?.id === profile.id}
                  key={profile.id}
                  onRemove={setRemoving}
                  onSelect={(selected) => selectPlayer(selected.id)}
                  profile={profile}
                />
              ))}
            </div>
          )}
        </section>

        <section className="minecraft-account-method">
          <div className="minecraft-method-heading">
            <span className="offline-mark"><Fingerprint size={17} /></span>
            <div><h2>Offline player profiles</h2><p>Local identities for permitted offline-mode play</p></div>
            <span className="minecraft-method-count">{offlineProfiles.length} PROFILES</span>
          </div>
          <p className="minecraft-method-description">Create a username and local appearance without connecting an external account. These profiles are not official Minecraft accounts.</p>
          <div className="minecraft-method-footer">
            <span><Info size={14} /> Never authenticates Minecraft ownership</span>
            <Button onClick={() => setCreateOpen(true)} size="small" variant="outline"><Plus size={14} /> Create offline profile</Button>
          </div>
          {offlineProfiles.length > 0 && (
            <div className="connection-player-list">
              {offlineProfiles.map((profile) => (
                <ConnectionRow
                  active={activePlayer?.id === profile.id}
                  key={profile.id}
                  onRemove={setRemoving}
                  onSelect={(selected) => selectPlayer(selected.id)}
                  profile={profile}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="identity-disclaimer">
        <Info size={15} />
        <p><strong>Offline profiles cannot join servers requiring an authenticated Microsoft account.</strong> Servers control their own access requirements. Connecting an account here does not verify game ownership in the demo.</p>
      </section>

      {createOpen && <PlayerProfileDialog key="new-offline-profile" onOpenChange={setCreateOpen} open />}
      <MicrosoftConnectDialog onOpenChange={setConnectOpen} open={connectOpen} />
      <RemovePlayerProfileDialog
        onOpenChange={(open) => {
          if (!open) setRemoving(null)
        }}
        onRemove={deletePlayerProfile}
        open={Boolean(removing)}
        profile={removing}
      />
    </div>
  )
}
