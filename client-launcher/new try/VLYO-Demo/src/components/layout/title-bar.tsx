import { useState } from 'react'
import {
  ArrowUpRight,
  Bell,
  Check,
  ChevronDown,
  LogOut,
  Minus,
  Square,
  X,
} from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { PlayerAvatar } from '../../features/identity/player-avatar'
import { useIdentity } from '../../lib/identity/use-identity'
import { useDemo } from '../../lib/use-demo'
import { BrandMark } from '../brand/brand-mark'
import { Button } from '../ui/button'
import { Tooltip } from '../ui/tooltip'

const routeNames: Record<string, string> = {
  '/': 'Home',
  '/play': 'Minecraft',
  '/installations': 'Installations',
  '/settings': 'Settings',
  '/roadmap': 'Roadmap',
  '/account': 'VLYO Account',
  '/accounts': 'Minecraft Accounts',
  '/profiles': 'Player Profiles',
  '/players': 'Player Discovery',
  '/my-profile': 'My VLYO Profile',
  '/profile/edit': 'Edit Profile',
  '/profile/privacy': 'Profile Privacy',
}

export function TitleBar() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { notify } = useDemo()
  const {
    account,
    activePlayer,
    playerProfiles,
    selectPlayer,
    signOut,
  } = useIdentity()
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const currentPage = routeNames[pathname]
    ?? (pathname.startsWith('/player/') ? 'Player Profile' : 'Roadmap')

  return (
    <header className="title-bar">
      <div className="title-brand">
        <Link aria-label="VLYO home" className="title-brand-link" to="/">
          <BrandMark size={20} />
          <span>VLYO</span>
        </Link>
        <span className="title-divider" />
        <span className="title-product">{currentPage}</span>
      </div>

      <div className="title-actions">
        <div className="title-popover-wrap">
          <Tooltip content="Demo notifications">
            <Button
              aria-expanded={notificationsOpen}
              aria-label="Notifications"
              className="title-action"
              onClick={() => {
                setNotificationsOpen((open) => !open)
                setProfileOpen(false)
              }}
              size="icon"
              variant="ghost"
            >
              <Bell size={16} />
              <span className="notification-dot" />
            </Button>
          </Tooltip>
          {notificationsOpen && (
            <div className="title-popover notification-popover">
              <div className="popover-heading">
                <div>
                  <strong>Notifications</strong>
                  <span>Just for this demo</span>
                </div>
                <span className="count-chip">2</span>
              </div>
              <div className="notification-row">
                <span className="notification-icon"><BrandMark size={15} /></span>
                <div>
                  <strong>VLYO is taking shape</strong>
                  <p>Your VLYO demo is ready to explore.</p>
                  <small>Just now</small>
                </div>
              </div>
              <div className="notification-row">
                <span className="notification-icon update"><ArrowUpRight size={15} /></span>
                <div>
                  <strong>Roadmap preview</strong>
                  <p>Explore how the ecosystem grows from V1 to V5.</p>
                  <small>Today</small>
                </div>
              </div>
              <Link
                className="popover-link"
                onClick={() => setNotificationsOpen(false)}
                to="/roadmap"
              >
                View roadmap
              </Link>
            </div>
          )}
        </div>

        <div className="title-popover-wrap">
          <button
            aria-expanded={profileOpen}
            className="profile-chip player-switcher-chip"
            onClick={() => {
              setProfileOpen((open) => !open)
              setNotificationsOpen(false)
            }}
            type="button"
          >
            {activePlayer
              ? <PlayerAvatar profile={activePlayer} />
              : <span className="avatar avatar-small">?</span>}
            <span className="profile-chip-name">{activePlayer?.username ?? 'Select player'}</span>
            <ChevronDown size={13} />
          </button>
          {profileOpen && (
            <div className="title-popover profile-popover player-switcher-popover">
              <div className="player-switcher-heading">
                <span className="identity-eyebrow">ACTIVE MINECRAFT PLAYER</span>
                {activePlayer ? (
                  <div className="player-switcher-current">
                    <PlayerAvatar large profile={activePlayer} />
                    <div>
                      <strong>{activePlayer.displayName}</strong>
                      <small>@{activePlayer.username} · {activePlayer.accountType === 'microsoft' ? 'Microsoft demo' : 'OFFLINE'}</small>
                    </div>
                  </div>
                ) : <p className="player-switcher-empty">Create or connect a player profile to get started.</p>}
              </div>
              <div aria-label="Select Minecraft player" className="player-switcher-list">
                {playerProfiles.map((profile) => {
                  const selected = profile.id === activePlayer?.id
                  return (
                    <button
                      aria-pressed={selected}
                      className={`player-switcher-option${selected ? ' player-switcher-option-active' : ''}`}
                      key={profile.id}
                      onClick={() => {
                        if (!selected) selectPlayer(profile.id)
                        setProfileOpen(false)
                      }}
                      type="button"
                    >
                      <PlayerAvatar profile={profile} />
                      <span><strong>{profile.username}</strong><small>{profile.accountType === 'microsoft' ? 'Microsoft · demo' : 'OFFLINE'}</small></span>
                      {selected && <Check size={14} />}
                    </button>
                  )
                })}
              </div>
              <Link className="popover-link" onClick={() => setProfileOpen(false)} to="/profiles">
                Manage player profiles
              </Link>
              <Link className="player-switcher-account" onClick={() => setProfileOpen(false)} to="/account">
                <span className="avatar avatar-small">{account?.displayName.slice(0, 1).toUpperCase() ?? 'V'}</span>
                <span><strong>{account?.displayName ?? 'VLYO account'}</strong><small>{account?.email ?? 'Demo identity'} · VLYO account</small></span>
                <ChevronDown aria-hidden="true" size={13} />
              </Link>
              <button
                className="popover-link muted-link"
                onClick={() => {
                  setProfileOpen(false)
                  void signOut()
                    .then(() => navigate('/auth/welcome'))
                    .catch((error: unknown) => notify(
                      error instanceof Error ? error.message : 'Unable to sign out of the demo.',
                      'warning',
                    ))
                }}
                type="button"
              >
                <LogOut size={14} /> Sign out of VLYO
              </button>
            </div>
          )}
        </div>

        <span className="title-window-separator" />
        <Tooltip content="Preview minimize control">
          <Button
            aria-label="Preview minimize control"
            className="window-control"
            onClick={() => notify('Window controls are simulated in this browser preview.')}
            size="icon"
            variant="ghost"
          >
            <Minus size={15} />
          </Button>
        </Tooltip>
        <Tooltip content="Preview maximize control">
          <Button
            aria-label="Preview maximize control"
            className="window-control"
            onClick={() => notify('Window controls are simulated in this browser preview.')}
            size="icon"
            variant="ghost"
          >
            <Square size={12} />
          </Button>
        </Tooltip>
        <Tooltip content="Preview close control">
          <Button
            aria-label="Preview close control"
            className="window-control close-control"
            onClick={() => notify('Window controls are simulated in this browser preview.')}
            size="icon"
            variant="ghost"
          >
            <X size={15} />
          </Button>
        </Tooltip>
      </div>
    </header>
  )
}
