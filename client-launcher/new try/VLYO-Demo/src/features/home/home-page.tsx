import { useState } from 'react'
import {
  ArrowUpRight,
  Blocks,
  Clock3,
  Compass,
  Crosshair,
  Cpu,
  FolderPlus,
  Gamepad2,
  Layers3,
  Play,
  Plus,
  ShieldCheck,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../../components/ui/button'
import { useIdentity } from '../../lib/identity/use-identity'
import { useDemo } from '../../lib/use-demo'
import { InstallationDialog } from '../launcher/installation-dialog'
import { LaunchPreviewDialog } from '../launcher/launch-preview-dialog'
import { PlayerAvatar } from '../identity/player-avatar'

const quickActions = [
  { title: 'Installations', detail: 'Manage profiles', icon: Layers3, href: '/installations' },
  { title: 'Browse mods', detail: 'Planned for V1', icon: Blocks, href: '/roadmap?feature=mods' },
  { title: 'HUD & crosshair', detail: 'Planned for V1', icon: Crosshair, href: '/roadmap?feature=hud' },
  { title: 'VLYO roadmap', detail: 'See what’s ahead', icon: Compass, href: '/roadmap' },
]

export function HomePage() {
  const { installations, selectedInstallation } = useDemo()
  const { account, activePlayer } = useIdentity()
  const [createOpen, setCreateOpen] = useState(false)
  const [launchOpen, setLaunchOpen] = useState(false)

  return (
    <div className="page-content home-page">
      <div className="home-topline">
        <div className="breadcrumb"><span>VLYO CLIENT</span><i>/</i> HOME</div>
        <div className="home-date">DESKTOP PREVIEW</div>
      </div>

      <section className="welcome-row">
        <div>
          <h1>Welcome back, <span>{account?.displayName ?? 'Player'}</span></h1>
          <p>Your Minecraft profiles, ready when you are.</p>
        </div>
        <div className="membership-chip">
          <span className="membership-gem"><ShieldCheck size={15} /></span>
          <div><small>VLYO ACCOUNT</small><strong>{account?.email ?? 'Demo identity'} <span>· Demo</span></strong></div>
        </div>
      </section>

      <section aria-label="Featured Minecraft profile" className="launcher-hero">
        <img alt="" className="hero-world-art" src="/world-art.svg" />
        <div className="hero-content">
          <div className="hero-overline"><span className="hero-live-dot" /> MINECRAFT JAVA EDITION</div>
          <h2>{selectedInstallation.name}</h2>
          <p className="hero-copy">
            Version {selectedInstallation.version} <span>·</span> {selectedInstallation.loader}
          </p>
          <div className="hero-meta">
            <span><span className="hero-meta-icon"><Clock3 size={13} /></span> Last played {selectedInstallation.lastPlayed}</span>
            <span className="hero-meta-divider" />
            <span><span className="hero-meta-icon"><Cpu size={13} /></span> {selectedInstallation.memoryGb} GB allocated</span>
            <span className="hero-meta-divider" />
            <span>{selectedInstallation.playtime === '—' ? 'Not played yet' : `${selectedInstallation.playtime} played`}</span>
          </div>
          <div className="hero-player-identity">
            {activePlayer
              ? <PlayerAvatar profile={activePlayer} />
              : <span className="hero-player-empty"><Gamepad2 size={15} /></span>}
            <span className="hero-player-copy">
              <small>ACTIVE MINECRAFT PLAYER</small>
              <strong>{activePlayer?.username ?? 'No player selected'}</strong>
            </span>
            <span className={`account-type-badge ${activePlayer?.accountType === 'microsoft' ? 'account-type-microsoft' : 'account-type-offline'}`}>
              {activePlayer?.accountType === 'microsoft' ? 'MICROSOFT · DEMO' : activePlayer ? 'OFFLINE' : 'NOT SET'}
            </span>
            <Link aria-label="Switch Minecraft player" className="hero-player-switch" to="/profiles">Switch</Link>
          </div>
          <div className="hero-actions">
            <Button className="hero-play-button" onClick={() => setLaunchOpen(true)} variant="primary">
              <Play size={15} fill="currentColor" /> Play demo
            </Button>
            <Link className="hero-manage-link" to="/installations">
              Manage installations <ArrowUpRight size={14} />
            </Link>
          </div>
        </div>
        <div className="hero-art-label">
          <span>SELECTED PROFILE</span>
          <strong>{selectedInstallation.version}</strong>
          <span>{selectedInstallation.loader}</span>
        </div>
        <div className="hero-demo-label">PREVIEW ONLY</div>
      </section>

      <section aria-label="Launcher details" className="launcher-facts">
        <span><Clock3 size={14} /><strong>24h 36m</strong> total playtime</span>
        <Link to="/installations"><Layers3 size={14} /><strong>{installations.length}</strong> profiles <ArrowUpRight size={13} /></Link>
        <span><Cpu size={14} /><strong>Java 21</strong> simulated runtime</span>
      </section>

      <section className="dashboard-section quick-section">
        <div className="section-heading-row">
          <div>
            <div className="section-eyebrow">VLYO CLIENT</div>
            <h2>Quick access</h2>
          </div>
        </div>
        <div className="quick-action-grid">
          {quickActions.map(({ title, detail, icon: Icon, href }) => (
            <Link className="quick-action-card" key={title} to={href}>
              <span className="quick-action-icon"><Icon size={16} strokeWidth={1.8} /></span>
              <span className="quick-action-copy"><strong>{title}</strong><small>{detail}</small></span>
              <ArrowUpRight className="quick-arrow" size={15} />
            </Link>
          ))}
        </div>
      </section>

      <section className="dashboard-lower-grid">
        <div className="dashboard-card recent-card">
          <div className="card-header">
            <div>
              <div className="section-eyebrow">YOUR LIBRARY</div>
              <h2>Recent profiles</h2>
            </div>
            <Link className="text-link" to="/installations">All installations <ArrowUpRight size={13} /></Link>
          </div>
          <div className="recent-profile-list">
            {installations.slice(0, 3).map((installation, index) => (
              <div className="recent-profile" key={installation.id}>
                <div className={`recent-profile-art recent-art-${index % 2}`}>
                  <img alt="" src="/world-art.svg" />
                  <span>{installation.loader.slice(0, 1)}</span>
                </div>
                <div className="recent-profile-copy">
                  <strong>{installation.name}</strong>
                  <span>{installation.version} <i>·</i> {installation.loader} <i>·</i> {installation.playtime}</span>
                </div>
                {installation.isPrimary ? <span className="primary-label">SELECTED</span> : <span className="recent-profile-last">{installation.lastPlayed}</span>}
              </div>
            ))}
          </div>
          <button className="create-inline-button" onClick={() => setCreateOpen(true)} type="button">
            <span><Plus size={14} /></span> Create another profile
          </button>
        </div>

        <div className="dashboard-card news-card">
          <div className="card-header">
            <div>
              <div className="section-eyebrow">FROM VLYO</div>
              <h2>The next chapters</h2>
            </div>
            <span className="news-version">V1—V5</span>
          </div>
          <div className="news-copy">
            <span className="news-current">CURRENT DESIGN PHASE</span>
            <strong>A focused foundation for the wider VLYO ecosystem.</strong>
            <p>Explore the staged plan for launcher, community, creator and global experiences.</p>
          </div>
          <Link className="text-link" to="/roadmap">Explore the roadmap <ArrowUpRight size={13} /></Link>
        </div>
      </section>

      <div className="home-disclaimer">
        <span><FolderPlus size={13} /> Standalone frontend demonstration</span>
        <span>VLYO is an independent third-party project; not affiliated with Mojang Studios or Microsoft.</span>
      </div>

      {createOpen && <InstallationDialog onOpenChange={setCreateOpen} open={createOpen} />}
      {launchOpen && (
        <LaunchPreviewDialog
          installation={selectedInstallation}
          onOpenChange={setLaunchOpen}
          open={launchOpen}
        />
      )}
    </div>
  )
}
