import { useState, type FormEvent } from 'react'
import {
  ArrowRight,
  AtSign,
  CalendarDays,
  Check,
  ChevronRight,
  LogOut,
  Mail,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../../components/ui/button'
import { useIdentity } from '../../lib/identity/use-identity'

function formatAccountDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Not available'
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'long' }).format(date)
}

export function VlyoAccountPage() {
  const {
    account,
    accounts,
    isAuthenticated,
    persistenceError,
    playerProfiles,
    signOut,
    switchAccount,
    updateAccountDisplayName,
  } = useIdentity()
  const navigate = useNavigate()
  const [draft, setDraft] = useState({ accountId: account?.id ?? '', displayName: account?.displayName ?? '' })
  const [error, setError] = useState('')
  const [savedAccountId, setSavedAccountId] = useState('')
  const [signingOut, setSigningOut] = useState(false)
  const displayName = draft.accountId === account?.id
    ? draft.displayName
    : account?.displayName ?? ''
  const saved = savedAccountId === account?.id

  const updateName = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setSavedAccountId('')
    try {
      updateAccountDisplayName(displayName)
      setSavedAccountId(account?.id ?? '')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The account could not be updated.')
    }
  }

  const signOutAndReturn = () => {
    setSigningOut(true)
    void signOut()
      .then(() => navigate('/auth/welcome'))
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Unable to sign out of the demo.'))
      .finally(() => setSigningOut(false))
  }

  return (
    <div className="page-content identity-page vlyo-account-page">
      <div className="page-heading-row">
        <div>
          <div className="breadcrumb"><span>IDENTITY</span><i>/</i> VLYO ACCOUNT</div>
          <h1>Your VLYO account</h1>
          <p className="page-subtitle">One account for the VLYO ecosystem. Minecraft players are managed separately.</p>
        </div>
        <span className="auth-status-badge"><span /> DEMO {isAuthenticated ? 'SIGNED IN' : 'SIGNED OUT'}</span>
      </div>

      {persistenceError && <p className="identity-storage-warning" role="status">Browser storage is unavailable. Account changes may not survive a refresh.</p>}

      <section className="vlyo-account-hero">
        <span className="vlyo-account-avatar">{account?.displayName.slice(0, 1).toUpperCase() ?? 'V'}</span>
        <div className="vlyo-account-hero-copy">
          <span className="identity-eyebrow">VLYO IDENTITY · DEMONSTRATION</span>
          <h2>{account?.displayName ?? 'Signed out'}</h2>
          <p>{account?.email ?? 'Sign in to see your VLYO account.'}</p>
        </div>
        <span className="vlyo-account-method"><ShieldCheck size={14} /> {account?.loginMethod === 'google' ? 'Google · simulated' : 'Email · simulated'}</span>
      </section>

      <div className="vlyo-account-layout">
        <div className="vlyo-account-main">
          <section className="identity-panel">
            <div className="identity-panel-heading">
              <span className="identity-panel-icon"><UserRound size={16} /></span>
              <div><h2>Account details</h2><p>Profile information for your VLYO account only.</p></div>
            </div>
            <form className="identity-form account-details-form" onSubmit={updateName}>
              <label className="identity-field">
                <span>VLYO display name</span>
                <div className="identity-account-input">
                  <UserRound size={15} />
                  <input
                    autoComplete="name"
                    maxLength={32}
                    onChange={(event) => {
                      setDraft({ accountId: account?.id ?? '', displayName: event.target.value })
                      setSavedAccountId('')
                    }}
                    required
                    value={displayName}
                  />
                </div>
              </label>
              <label className="identity-field">
                <span>Email address</span>
                <div className="identity-account-input identity-readonly-input">
                  <Mail size={15} />
                  <input aria-readonly="true" readOnly value={account?.email ?? ''} />
                  <span>DEMO</span>
                </div>
              </label>
              <div className="identity-account-readonly-grid">
                <div><span>Login method</span><strong>{account?.loginMethod === 'google' ? 'Google · simulated' : 'Email and password · simulated'}</strong></div>
                <div><span>Created</span><strong><CalendarDays size={13} /> {account ? formatAccountDate(account.createdAt) : '—'}</strong></div>
              </div>
              {error && <p className="identity-form-error" role="alert">{error}</p>}
              {saved && <p className="identity-form-success" role="status"><Check size={14} /> Account display name updated in this browser.</p>}
              <div className="identity-dialog-actions">
                <Link className="identity-text-link" to="/auth/forgot-password">Password recovery <ChevronRight size={14} /></Link>
                <Button type="submit" variant="primary">Save changes</Button>
              </div>
            </form>
          </section>

          <section className="identity-panel account-player-link-panel">
            <div className="identity-panel-heading">
              <span className="identity-panel-icon"><AtSign size={16} /></span>
              <div><h2>Minecraft player identities</h2><p>Separate game profiles linked to this VLYO account.</p></div>
            </div>
            <div className="account-player-link-row">
              <div><strong>{playerProfiles.length} player {playerProfiles.length === 1 ? 'profile' : 'profiles'}</strong><span>Active player identity is used by the launcher.</span></div>
              <Link className="identity-outline-link" to="/profiles">Manage profiles <ArrowRight size={14} /></Link>
            </div>
          </section>

          {accounts.length > 1 && (
            <section className="identity-panel">
              <div className="identity-panel-heading">
                <span className="identity-panel-icon"><UserRound size={16} /></span>
                <div><h2>Demo accounts on this device</h2><p>Switching here is local and does not verify credentials.</p></div>
              </div>
              <div className="local-account-list">
                {accounts.map((item) => (
                  <div className="local-account-row" key={item.id}>
                    <span className="local-account-avatar">{item.displayName.slice(0, 1).toUpperCase()}</span>
                    <span><strong>{item.displayName}</strong><small>{item.email}</small></span>
                    {item.id === account?.id
                      ? <span className="player-active-label"><Check size={11} /> CURRENT</span>
                      : <Button onClick={() => switchAccount(item.id)} size="small" variant="outline">Switch account</Button>}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="vlyo-account-aside">
          <section className="identity-panel account-security-panel">
            <span className="identity-eyebrow">ACCOUNT STATUS</span>
            <div className="account-security-state"><ShieldCheck size={17} /><strong>Demo authentication</strong></div>
            <p>VLYO sign-in, Google selection, and recovery are simulated locally. No credentials or tokens are saved.</p>
            <div className="identity-divider" />
            <div className="account-security-detail"><span>Session</span><strong>{isAuthenticated ? 'Signed in' : 'Signed out'}</strong></div>
            <div className="account-security-detail"><span>Created</span><strong>{account ? formatAccountDate(account.createdAt) : '—'}</strong></div>
            <Button
              className="account-signout-button"
              disabled={signingOut}
              onClick={signOutAndReturn}
              variant="outline"
            >
              <LogOut size={14} /> {signingOut ? 'Signing out…' : 'Sign out'}
            </Button>
          </section>
          <section className="account-ecosystem-note">
            <span className="identity-eyebrow">ONE VLYO ACCOUNT</span>
            <strong>Built to connect the ecosystem.</strong>
            <p>Launcher, Website, Social, Hosting, Shop, Esports and future VLYO services will share one account when connected.</p>
            <span className="roadmap-chip">FUTURE SERVICES · ROADMAP</span>
          </section>
        </aside>
      </div>
    </div>
  )
}
