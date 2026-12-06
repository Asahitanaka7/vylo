import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowRight, Library, PackageOpen, PackageSearch, Settings, ShieldCheck, Users } from '@/components/ui/Icon'
import { Button } from '@/components/ui/Button'
import { useInstances } from '@/hooks/use-instances'
import { api } from '@/lib/api'
import { useT } from '@/i18n'
import type { Instance } from '@refract/core'
import './home.css'
import { useOpenSocialTab } from '@/components/social/SocialRailContext'

export const Route = createFileRoute('/')({
  component: VlyoHome,
})

function recentFirst(instances: Instance[]) {
  return [...instances].sort((a, b) => {
    const timeA = Date.parse(a.lastPlayed ?? a.createdAt) || 0
    const timeB = Date.parse(b.lastPlayed ?? b.createdAt) || 0
    return timeB - timeA
  })
}

function formatPlaytime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds <= 0) return '—'
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`
}

function accountTypeLabel(type: string) {
  if (type === 'microsoft') return 'Microsoft'
  if (type === 'yggdrasil') return 'Yggdrasil'
  return 'Offline'
}

function VlyoHome() {
  const t = useT()
  const openSocialTab = useOpenSocialTab()
  const instancesQuery = useInstances()
  const accountQuery = useQuery({
    queryKey: ['auth', 'active'],
    queryFn: () => api.auth.active(),
    staleTime: 0,
  })
  const instances = useMemo(() => instancesQuery.data ?? [], [instancesQuery.data])
  const recent = useMemo(() => recentFirst(instances), [instances])
  const featured = instances.find((instance) => instance.pinned) ?? recent[0]
  const account = accountQuery.data ?? null
  const quickLinks = [
    { label: t.vlyoHome.library, detail: t.vlyoHome.libraryDetail, icon: Library, to: '/library' as const },
    { label: t.vlyoHome.mods, detail: t.vlyoHome.modsDetail, icon: PackageSearch, to: '/browse' as const },
    { label: t.vlyoHome.modpacks, detail: t.vlyoHome.modpacksDetail, icon: PackageOpen, to: '/modpacks' as const },
    { label: t.vlyoHome.settings, detail: t.vlyoHome.settingsDetail, icon: Settings, to: '/settings' as const },
  ]

  return (
    <div className="vlyo-home">
      <header className="vlyo-home-heading">
        <div>
          <div className="vlyo-home-eyebrow">VLYO / LAUNCHER</div>
          <h1>{t.vlyoHome.welcome}{account ? ` ${account.username}` : ''}</h1>
          <p>{t.vlyoHome.subtitle}</p>
        </div>
        <div className="vlyo-home-account">
          <span className="vlyo-home-account-icon"><ShieldCheck size={17} /></span>
          <span className="vlyo-home-account-copy">
            <small>{t.vlyoHome.minecraftAccount}</small>
            <strong>
              {accountQuery.isPending
                ? t.vlyoHome.checkingAccount
                : account
                  ? `${account.username} · ${accountTypeLabel(account.type)}`
                  : t.vlyoHome.noAccount}
            </strong>
          </span>
          <Button asChild size="sm" variant="outline">
            <Link to="/account">{t.vlyoHome.manage}</Link>
          </Button>
        </div>
      </header>

      {accountQuery.isError && (
        <div className="vlyo-home-alert" role="alert">
          <span>{t.vlyoHome.accountLoadFailed}</span>
          <Button
            disabled={accountQuery.isFetching}
            onClick={() => void accountQuery.refetch()}
            size="sm"
            variant="outline"
          >
            {t.vlyoHome.retry}
          </Button>
        </div>
      )}

      <section aria-label={t.vlyoHome.featuredSetup} className="vlyo-home-feature">
        {instancesQuery.isPending ? (
          <div className="vlyo-home-empty">{t.vlyoHome.loadingInstances}</div>
        ) : instancesQuery.isError ? (
          <div className="vlyo-home-empty" role="alert">
            <p>{t.vlyoHome.instancesLoadFailed}</p>
            <Button
              disabled={instancesQuery.isFetching}
              onClick={() => void instancesQuery.refetch()}
              size="sm"
              variant="outline"
            >
              {t.vlyoHome.retry}
            </Button>
          </div>
        ) : featured ? (
          <>
            <div className="vlyo-home-feature-main">
              <div className="vlyo-home-eyebrow">{t.vlyoHome.featuredSetup}</div>
              <h2>{featured.name}</h2>
              <p className="vlyo-home-version">
                Minecraft {featured.minecraftVersion}
                <span>·</span>
                {featured.modLoader
                  ? `${featured.modLoader} ${featured.modLoaderVersion ?? ''}`.trim()
                  : t.vlyoHome.vanilla}
              </p>
              <p className="vlyo-home-install-state">
                <span className={featured.isInstalled ? 'vlyo-state-dot vlyo-state-ready' : 'vlyo-state-dot'} />
                {featured.isInstalled ? t.vlyoHome.installed : t.vlyoHome.installRequired}
              </p>
              <div className="vlyo-home-actions">
                <Button asChild size="lg" variant="primary">
                  <Link to="/library">
                    {featured.isInstalled ? t.vlyoHome.openLibrary : t.vlyoHome.setupMinecraft}
                    <ArrowRight size={15} />
                  </Link>
                </Button>
                <Button
                  onClick={() => openSocialTab('party')}
                  size="lg"
                  variant="outline"
                >
                  <Users size={15} />
                  {t.vlyoSocial.openParty}
                </Button>
              </div>
            </div>
            <div className="vlyo-home-feature-side">
              <div className="vlyo-home-side-label">{t.vlyoHome.playProfile}</div>
              <strong>{featured.name}</strong>
              <div className="vlyo-home-side-rule" />
              <div className="vlyo-home-metric">
                <span>{t.vlyoHome.playtime}</span>
                <strong>{formatPlaytime(featured.totalTimePlayed)}</strong>
              </div>
              <div className="vlyo-home-metric">
                <span>{t.vlyoHome.memory}</span>
                <strong>{(featured.memoryMb / 1024).toFixed(1)} GB</strong>
              </div>
              <Link className="vlyo-home-text-link" to="/library">
                {t.vlyoHome.viewAllInstallations}
                <ArrowRight size={14} />
              </Link>
            </div>
          </>
        ) : (
          <div className="vlyo-home-empty">
            <div className="vlyo-home-eyebrow">{t.vlyoHome.noInstallations}</div>
            <h2>{t.vlyoHome.createFirstTitle}</h2>
            <p>{t.vlyoHome.createFirstDescription}</p>
            <Button asChild variant="primary">
              <Link to="/library">
                {t.vlyoHome.openLibrary}
                <ArrowRight size={15} />
              </Link>
            </Button>
          </div>
        )}
      </section>

      <section aria-label={t.vlyoHome.quickAccess} className="vlyo-home-quick">
        <div className="vlyo-home-section-heading">
          <div>
            <div className="vlyo-home-eyebrow">{t.vlyoHome.workspace}</div>
            <h2>{t.vlyoHome.quickAccess}</h2>
          </div>
        </div>
        <div className="vlyo-home-quick-grid">
          {quickLinks.map(({ label, detail, icon: Icon, to }) => (
            <Link className="vlyo-home-quick-link" key={to} to={to}>
              <span className="vlyo-home-quick-icon"><Icon size={17} /></span>
              <span className="vlyo-home-quick-copy">
                <strong>{label}</strong>
                <small>{detail}</small>
              </span>
              <ArrowRight className="vlyo-home-quick-arrow" size={14} />
            </Link>
          ))}
        </div>
      </section>

      {recent.length > 0 && (
        <section aria-label={t.vlyoHome.recentInstallations} className="vlyo-home-recent">
          <div className="vlyo-home-section-heading">
            <div>
              <div className="vlyo-home-eyebrow">{t.vlyoHome.yourLibrary}</div>
              <h2>{t.vlyoHome.recentInstallations}</h2>
            </div>
            <Link className="vlyo-home-text-link" to="/library">
              {t.vlyoHome.viewAll}
              <ArrowRight size={14} />
            </Link>
          </div>
          <div className="vlyo-home-recent-list">
            {recent.slice(0, 3).map((instance) => (
              <Link className="vlyo-home-recent-row" key={instance.id} to="/library">
                <span className="vlyo-home-recent-icon"><Library size={16} /></span>
                <span className="vlyo-home-recent-copy">
                  <strong>{instance.name}</strong>
                  <small>
                    {instance.minecraftVersion}
                    <span>·</span>
                    {instance.modLoader ?? t.vlyoHome.vanilla}
                  </small>
                </span>
                <span className={`vlyo-home-status${instance.isInstalled ? ' vlyo-home-status-ready' : ''}`}>
                  {instance.isInstalled ? t.vlyoHome.installed : t.vlyoHome.installRequired}
                </span>
                <ArrowRight className="vlyo-home-quick-arrow" size={14} />
              </Link>
            ))}
          </div>
        </section>
      )}

      <p className="vlyo-home-disclaimer">{t.vlyoHome.engineNote}</p>
    </div>
  )
}
