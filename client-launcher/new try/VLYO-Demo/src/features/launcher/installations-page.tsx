import { useMemo, useState } from 'react'
import {
  ArrowDownWideNarrow,
  Check,
  Clock3,
  Gamepad2,
  FolderOpen,
  Grid2X2,
  List,
  Play,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { Button } from '../../components/ui/button'
import { Tooltip } from '../../components/ui/tooltip'
import { useIdentity } from '../../lib/identity/use-identity'
import { Link } from 'react-router-dom'
import { InstallationDialog } from './installation-dialog'
import { LaunchPreviewDialog } from './launch-preview-dialog'
import { useDemo } from '../../lib/use-demo'
import type { Installation, ModLoader } from '../../types/domain'
import { PlayerAvatar } from '../identity/player-avatar'

function InstallationCard({
  installation,
  active,
  onSelect,
  onLaunch,
}: {
  installation: Installation
  active: boolean
  onSelect: () => void
  onLaunch: () => void
}) {
  return (
    <article className={`installation-card${active ? ' installation-card-active' : ''}`}>
      <div className="installation-cover">
        <img alt="" src="/world-art.svg" />
        <span className="cover-gradient" />
        <div className="installation-cover-top">
          <span className="installation-loader-tag">{installation.loader}</span>
          <Tooltip content={active ? 'Selected profile' : 'Select profile'}>
            <button
              aria-label={`Set ${installation.name} as active profile`}
              aria-pressed={active}
              className={`installation-select${active ? ' installation-select-active' : ''}`}
              onClick={onSelect}
              type="button"
            >
              {active ? <Check size={14} /> : <span />}
            </button>
          </Tooltip>
        </div>
        <div className="installation-cover-caption">
          <span>MINECRAFT JAVA</span>
          <strong>{installation.version}</strong>
        </div>
      </div>
      <div className="installation-card-content">
        <div className="installation-title-row">
          <div>
            <h3>{installation.name}</h3>
            <p>{installation.loader}{installation.loaderVersion !== '—' ? ` ${installation.loaderVersion}` : ''}</p>
          </div>
          {active && <span className="primary-label">SELECTED</span>}
        </div>
        <div className="installation-meta-row">
          <span><Clock3 size={13} /> {installation.lastPlayed}</span>
          <span>{installation.memoryGb} GB memory</span>
        </div>
        <div className="installation-card-footer">
          <span className="mock-profile-label">DEMO PROFILE</span>
          <Button onClick={onLaunch} size="small" variant={active ? 'primary' : 'secondary'}>
            <Play size={13} fill="currentColor" /> Play
          </Button>
        </div>
      </div>
    </article>
  )
}

export function InstallationsPage({
  view = 'installations',
}: {
  view?: 'launcher' | 'installations'
}) {
  const { installations, selectedInstallation, selectInstallation } = useDemo()
  const { activePlayer } = useIdentity()
  const [search, setSearch] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const [launching, setLaunching] = useState<Installation | null>(null)
  const [listView, setListView] = useState(false)
  const [filterOpen, setFilterOpen] = useState(false)
  const [loaderFilter, setLoaderFilter] = useState<ModLoader | 'All'>('All')
  const [newestAddedFirst, setNewestAddedFirst] = useState(true)
  const filteredInstallations = useMemo(() => {
    const term = search.trim().toLowerCase()
    return installations
      .filter((item) => loaderFilter === 'All' || item.loader === loaderFilter)
      .filter((item) =>
        !term || `${item.name} ${item.version} ${item.loader}`.toLowerCase().includes(term),
      )
  }, [installations, loaderFilter, search])
  const sortedInstallations = newestAddedFirst
    ? filteredInstallations
    : [...filteredInstallations].reverse()

  return (
    <div className="page-content installations-page">
      <div className="page-heading-row">
        <div>
          <div className="breadcrumb"><span>PLAY</span><i>/</i> {view === 'launcher' ? 'MINECRAFT' : 'INSTALLATIONS'}</div>
          <h1>{view === 'launcher' ? 'Minecraft launcher' : 'Your installations'}</h1>
          <p className="page-subtitle">
            {view === 'launcher'
              ? 'Your profiles, versions and modloaders—organized in one calm workspace.'
              : 'Keep each Minecraft setup organized, separate and ready to personalize.'}
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)} variant="primary">
          <Plus size={16} /> New installation
        </Button>
      </div>

      {view === 'launcher' && (
        <div className="launcher-player-identity">
          {activePlayer
            ? <PlayerAvatar profile={activePlayer} />
            : <span className="sidebar-player-empty"><Gamepad2 size={16} /></span>}
          <span>
            <small>ACTIVE MINECRAFT PLAYER</small>
            <strong>{activePlayer?.username ?? 'No player selected'}</strong>
          </span>
          <span className={`account-type-badge ${activePlayer?.accountType === 'microsoft' ? 'account-type-microsoft' : 'account-type-offline'}`}>
            {activePlayer?.accountType === 'microsoft' ? 'MICROSOFT · DEMO' : activePlayer ? 'OFFLINE' : 'NOT SET'}
          </span>
          <span className="launcher-player-spacer" />
          <Link className="identity-text-link" to="/profiles">Switch player</Link>
        </div>
      )}

      <div className="installation-toolbar">
        <label className="search-field">
          <Search size={16} />
          <input
            aria-label="Search installations"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search installations…"
            value={search}
          />
        </label>
        <div className="filter-control-wrap">
          <Button
            aria-expanded={filterOpen}
            className="filter-button"
            onClick={() => setFilterOpen((value) => !value)}
            size="small"
            variant="outline"
          >
            <SlidersHorizontal size={14} /> Filters
            {loaderFilter !== 'All' && <span className="filter-count">1</span>}
          </Button>
          {filterOpen && (
            <div className="filter-popover">
              <div className="filter-popover-heading">
                <strong>Mod loader</strong>
                <button aria-label="Close filters" onClick={() => setFilterOpen(false)} title="Close filters" type="button"><X size={14} /></button>
              </div>
              {(['All', 'Vanilla', 'Fabric', 'Forge', 'NeoForge'] as const).map((loader) => (
                <button
                  aria-pressed={loaderFilter === loader}
                  className={`filter-option${loaderFilter === loader ? ' filter-option-active' : ''}`}
                  key={loader}
                  onClick={() => setLoaderFilter(loader)}
                  type="button"
                >
                  <span>{loader}</span>
                  {loaderFilter === loader && <Check size={14} />}
                </button>
              ))}
            </div>
          )}
        </div>
        <Tooltip content={listView ? 'Show grid view' : 'Show list view'}>
          <Button
            aria-label={listView ? 'Show grid view' : 'Show list view'}
            className="view-toggle"
            onClick={() => setListView((value) => !value)}
            size="icon"
            variant="outline"
          >
            {listView ? <Grid2X2 size={15} /> : <List size={15} />}
          </Button>
        </Tooltip>
        <span className="installation-count">{filteredInstallations.length} PROFILES</span>
      </div>

      {filteredInstallations.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon"><Search size={22} /></div>
          <h2>No profiles found</h2>
          <p>Try another name, game version or mod loader.</p>
          <Button
            onClick={() => {
              setSearch('')
              setLoaderFilter('All')
              setFilterOpen(false)
            }}
            variant="subtle"
          >
            Clear filters
          </Button>
        </div>
      ) : (
        <div className={`installation-grid${listView ? ' installation-list-view' : ''}`}>
          {sortedInstallations.map((installation) => (
            <InstallationCard
              active={selectedInstallation.id === installation.id}
              installation={installation}
              key={installation.id}
              onLaunch={() => setLaunching(installation)}
              onSelect={() => selectInstallation(installation.id)}
            />
          ))}
          <button className="add-installation-card" onClick={() => setCreateOpen(true)} type="button">
            <span className="add-card-icon"><Plus size={19} /></span>
            <strong>Create a new profile</strong>
            <span>Choose a version and loader</span>
          </button>
        </div>
      )}

      <div className="installation-footnote">
        <FolderOpen size={15} />
        <span>Each profile has its own game directory and settings in the planned launcher.</span>
        <span className="footnote-spacer" />
        <ArrowDownWideNarrow size={14} />
        <button
          aria-label={`Order installations: ${newestAddedFirst ? 'newest added first' : 'oldest added first'}`}
          onClick={() => setNewestAddedFirst((value) => !value)}
          type="button"
        >
          {newestAddedFirst ? 'Newest added first' : 'Oldest added first'}
        </button>
      </div>

      {createOpen && <InstallationDialog onOpenChange={setCreateOpen} open={createOpen} />}
      {launching && (
        <LaunchPreviewDialog
          installation={launching}
          onOpenChange={(open) => {
            if (!open) setLaunching(null)
          }}
          open
        />
      )}
    </div>
  )
}
