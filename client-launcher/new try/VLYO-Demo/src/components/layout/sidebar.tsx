import { useState } from 'react'
import {
  Blocks,
  CircleUserRound,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Crosshair,
  Fingerprint,
  Gamepad2,
  Globe2,
  Home,
  Layers3,
  Map,
  MessageCircle,
  PackageOpen,
  PencilRuler,
  Radio,
  SlidersHorizontal,
  Settings2,
  ShieldCheck,
  ShoppingBag,
  Store,
  Swords,
  UsersRound,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { BrandMark } from '../brand/brand-mark'
import { Button } from '../ui/button'
import { Tooltip } from '../ui/tooltip'
import { useIdentity } from '../../lib/identity/use-identity'
import { PlayerAvatar } from '../../features/identity/player-avatar'

type IconType = LucideIcon

interface NavigationItem {
  id: string
  label: string
  icon: IconType
  href: string
  version?: string
}

interface NavigationGroup {
  id: string
  label: string
  icon: IconType
  items: NavigationItem[]
}

const navigationGroups: NavigationGroup[] = [
  {
    id: 'play',
    label: 'Play',
    icon: Gamepad2,
    items: [
      { id: 'minecraft', label: 'Minecraft', icon: Gamepad2, href: '/play' },
      { id: 'installations', label: 'Installations', icon: Layers3, href: '/installations' },
      { id: 'players', label: 'My Player Profiles', icon: Fingerprint, href: '/profiles' },
    ],
  },
  {
    id: 'identity',
    label: 'Identity',
    icon: CircleUserRound,
    items: [
      { id: 'vlyo-account', label: 'VLYO Account', icon: CircleUserRound, href: '/account' },
      { id: 'social-profile', label: 'My VLYO Profile', icon: CircleUserRound, href: '/my-profile' },
      { id: 'minecraft-accounts', label: 'Account Management', icon: ShieldCheck, href: '/accounts' },
    ],
  },
  {
    id: 'explore',
    label: 'Explore',
    icon: Compass,
    items: [
      { id: 'mods', label: 'Browse Mods', icon: Blocks, href: '/roadmap?feature=mods', version: 'V1' },
      { id: 'modpacks', label: 'Modpacks', icon: PackageOpen, href: '/roadmap?feature=modpacks', version: 'V1' },
    ],
  },
  {
    id: 'customize',
    label: 'Customize',
    icon: SlidersHorizontal,
    items: [
      { id: 'hud', label: 'HUD & Crosshair', icon: Crosshair, href: '/roadmap?feature=hud', version: 'V1' },
      { id: 'shop', label: 'Shop & Inventory', icon: ShoppingBag, href: '/roadmap?feature=shop', version: 'V2' },
    ],
  },
  {
    id: 'community',
    label: 'Community',
    icon: UsersRound,
    items: [
      { id: 'social', label: 'VLYO Social', icon: MessageCircle, href: '/roadmap?feature=social', version: 'V2' },
      { id: 'players', label: 'Player discovery', icon: Compass, href: '/players' },
      { id: 'servers', label: 'VLYO Servers', icon: Radio, href: '/roadmap?feature=servers', version: 'V2' },
      { id: 'global-smp', label: 'Global SMP', icon: Globe2, href: '/roadmap?feature=global-smp', version: 'V3' },
      { id: 'esports', label: 'Esports', icon: Swords, href: '/roadmap?feature=esports', version: 'V3' },
      { id: 'reels', label: 'VLYO Reels', icon: Compass, href: '/roadmap?feature=reels', version: 'V3' },
    ],
  },
  {
    id: 'create',
    label: 'Create',
    icon: PencilRuler,
    items: [
      { id: 'marketplace', label: 'Creator Marketplace', icon: Store, href: '/roadmap?feature=marketplace', version: 'V4' },
    ],
  },
]

function isItemActive(
  item: NavigationItem,
  pathname: string,
  search: string,
) {
  const [path, query] = item.href.split('?')
  if (pathname !== path) return false
  return query ? search === `?${query}` : search === ''
}

export function Sidebar({
  collapsed,
  onToggle,
}: {
  collapsed: boolean
  onToggle: () => void
}) {
  const location = useLocation()
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    play: true,
    explore: true,
    customize: true,
    community: true,
    create: false,
    identity: true,
  })
  const { account, activePlayer } = useIdentity()
  const isHome = location.pathname === '/' && location.search === ''
  const isRoadmap = location.pathname === '/roadmap' && location.search === ''

  return (
    <aside className={`sidebar${collapsed ? ' sidebar-collapsed' : ''}`}>
      <div className="sidebar-brand">
        <Link aria-label="VLYO home" className="sidebar-brand-link" to="/">
          <span className="sidebar-logo"><BrandMark size={21} /></span>
          {!collapsed && <span className="sidebar-wordmark">VLYO</span>}
        </Link>
        {!collapsed && <span className="brand-build">CLIENT</span>}
      </div>

      <div className={`sidebar-active-player${collapsed ? ' sidebar-active-player-collapsed' : ''}`}>
        <Tooltip content={`Active Minecraft player: ${activePlayer?.username ?? 'none selected'}`}>
          <Link className="sidebar-player-link" to="/profiles">
            {activePlayer
              ? <PlayerAvatar profile={activePlayer} />
              : <span className="sidebar-player-empty"><Gamepad2 size={16} /></span>}
            {!collapsed && (
              <span className="sidebar-player-copy">
                <small>ACTIVE PLAYER</small>
                <strong>{activePlayer?.username ?? 'Choose a player'}</strong>
              </span>
            )}
            {!collapsed && <ChevronRight className="sidebar-player-chevron" size={14} />}
          </Link>
        </Tooltip>
      </div>

      <div className="sidebar-scroll">
        <div className="sidebar-section">
          {!collapsed && <div className="nav-section-label">Library</div>}
          <Tooltip content="Home">
            <Link
              aria-current={isHome ? 'page' : undefined}
              className={`nav-item${isHome ? ' nav-item-active' : ''}`}
              title="Home"
              to="/"
            >
              <Home size={16} strokeWidth={1.7} />
              {!collapsed && <span>Home</span>}
              {!collapsed && isHome && <span className="nav-active-mark" />}
            </Link>
          </Tooltip>
        </div>

        {navigationGroups.map((group) => (
          <div className="sidebar-section" key={group.id}>
            {!collapsed ? (
              <button
                aria-expanded={expanded[group.id]}
                className="nav-section-heading"
                onClick={() =>
                  setExpanded((current) => ({
                    ...current,
                    [group.id]: !current[group.id],
                  }))
                }
                title={group.label}
                type="button"
              >
                <group.icon aria-hidden="true" className="nav-group-icon" size={14} strokeWidth={1.7} />
                <span>{group.label}</span>
                <ChevronDown
                  className={expanded[group.id] ? '' : 'chevron-collapsed'}
                  size={13}
                />
              </button>
            ) : (
              <div className="nav-section-rule" />
            )}
            {(collapsed || expanded[group.id]) && (
              <div className="nav-items">
                {group.items.map((item) => {
                  const Icon = item.icon
                  const active = isItemActive(item, location.pathname, location.search)
                  const link = (
                    <Link
                      aria-current={active ? 'page' : undefined}
                      className={`nav-item${active ? ' nav-item-active' : ''}`}
                      key={item.id}
                      title={item.label}
                      to={item.href}
                    >
                      <Icon size={17} strokeWidth={1.8} />
                      {!collapsed && <span className="nav-item-label">{item.label}</span>}
                      {!collapsed && item.version && (
                        <span className={`nav-version nav-version-${item.version.toLowerCase()}`}>
                          {item.version}
                        </span>
                      )}
                      {!collapsed && active && <span className="nav-active-mark" />}
                    </Link>
                  )
                  return collapsed ? (
                    <Tooltip content={item.label} key={item.id}>{link}</Tooltip>
                  ) : link
                })}
              </div>
            )}
          </div>
        ))}

        <div className="sidebar-section roadmap-nav">
          {!collapsed && <div className="nav-section-label">Discover</div>}
          <Tooltip content="Roadmap">
            <Link
              aria-current={isRoadmap ? 'page' : undefined}
              className={`nav-item${isRoadmap ? ' nav-item-active' : ''}`}
              title="Roadmap"
              to="/roadmap"
            >
              <Map size={16} strokeWidth={1.7} />
              {!collapsed && <span>Roadmap</span>}
              {!collapsed && isRoadmap && <span className="nav-active-mark" />}
            </Link>
          </Tooltip>
        </div>
      </div>

      <div className="sidebar-footer">
        <Tooltip content="Settings">
          <Link
            aria-current={location.pathname === '/settings' ? 'page' : undefined}
            className={`nav-item settings-nav${location.pathname === '/settings' ? ' nav-item-active' : ''}`}
            title="Settings"
            to="/settings"
          >
            <Settings2 size={17} strokeWidth={1.8} />
            {!collapsed && <span>Settings</span>}
            {!collapsed && <span className="nav-active-mark" />}
          </Link>
        </Tooltip>
        <Tooltip content={collapsed ? `VLYO account: ${account?.displayName ?? 'signed out'}` : 'Manage VLYO account'}>
          <Link aria-label="VLYO account" className="sidebar-account" to="/account">
            <span className="avatar avatar-sidebar">{account?.displayName.slice(0, 1).toUpperCase() ?? 'V'}</span>
            {!collapsed && (
              <div className="sidebar-account-copy">
                <strong>{account?.displayName ?? 'Signed out'}</strong>
                <span><span className="account-status-dot" /> DEMO AUTH · SIGNED IN</span>
              </div>
            )}
          </Link>
        </Tooltip>
        {!collapsed && (
          <div className="sidebar-footer-meta">
            <span>LOCAL DEMO DATA</span>
            <span>v0.1.0</span>
          </div>
        )}
        <Tooltip content={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
          <Button
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="sidebar-toggle"
            onClick={onToggle}
            size="small"
            variant="ghost"
          >
            {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
            {!collapsed && <span>Collapse menu</span>}
          </Button>
        </Tooltip>
      </div>
    </aside>
  )
}
