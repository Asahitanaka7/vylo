import { createFileRoute, Link } from '@tanstack/react-router'
import { useEffect, useState, type FormEvent } from 'react'
import { ArrowRight, CheckCircle2, Fingerprint, Info, LogOut, ShieldCheck } from '@/components/ui/Icon'
import { Button } from '@/components/ui/Button'
import { useVlyoIdentity } from '@/lib/vlyo-identity'
import './vlyo-identity.css'

export const Route = createFileRoute('/vlyo-account')({
  component: VlyoAccountPage,
})

function VlyoAccountPage() {
  const { account, persistenceError, signOut, updateDisplayName } = useVlyoIdentity()
  const [displayName, setDisplayName] = useState(account?.displayName ?? '')
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    setDisplayName(account?.displayName ?? '')
    setError('')
    setSaved(false)
  }, [account?.id, account?.displayName])

  function saveName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSaved(false)
    try {
      updateDisplayName(displayName)
      setSaved(true)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The demo account could not be updated.')
    }
  }

  return (
    <div className="vlyo-identity-page">
      <header className="vlyo-identity-heading">
        <div>
          <div className="vlyo-identity-breadcrumb"><span>VLYO IDENTITY</span><i>/</i> ACCOUNT</div>
          <h1>Your VLYO account.</h1>
          <p>Manage the optional local demo identity. Minecraft accounts and launch access are separate.</p>
        </div>
        <span className="vlyo-identity-heading-icon"><Fingerprint size={19} /></span>
      </header>

      {persistenceError && <p className="vlyo-identity-message is-warning" role="status">{persistenceError}</p>}

      {account ? (
        <div className="vlyo-account-layout">
          <section className="vlyo-account-overview">
            <div className="vlyo-account-avatar">{account.displayName.slice(0, 1).toUpperCase()}</div>
            <div className="vlyo-account-overview-copy">
              <span className="vlyo-identity-eyebrow">LOCAL DEMO ACCOUNT</span>
              <h2>{account.displayName}</h2>
              <p>{account.email}</p>
            </div>
            <span className="vlyo-account-status"><i /> SIGNED IN</span>
            <p className="vlyo-account-overview-note">This identity is stored only in this app’s demo data. It does not authenticate with VLYO services.</p>
          </section>

          <section className="vlyo-account-panel">
            <div className="vlyo-account-panel-heading">
              <span><Fingerprint size={16} /></span>
              <div><h2>Account details</h2><p>Only demo profile information is stored.</p></div>
            </div>
            <form className="vlyo-auth-form" onSubmit={saveName}>
              <label>
                <span>Display name</span>
                <input autoComplete="nickname" maxLength={40} onChange={(event) => setDisplayName(event.target.value)} required value={displayName} />
              </label>
              <label>
                <span>Email address <small>local demo only</small></span>
                <input readOnly value={account.email} />
              </label>
              {error && <p className="vlyo-identity-message is-error" role="alert">{error}</p>}
              {saved && <p className="vlyo-identity-message is-success" role="status"><CheckCircle2 size={14} /> Demo display name updated.</p>}
              <Button type="submit" variant="primary">Save display name</Button>
            </form>

            <div className="vlyo-account-metadata">
              <div><span>Sign-in method</span><strong>{account.loginMethod === 'google-demo' ? 'Google selection · simulated' : 'Email · local demo'}</strong></div>
              <div><span>Account created</span><strong>{new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(account.createdAt))}</strong></div>
              <div><span>Credential status</span><strong>Passwords are not stored or verified</strong></div>
            </div>
          </section>

          <section className="vlyo-account-boundary">
            <span><ShieldCheck size={16} /></span>
            <div><strong>Separate from your Minecraft account</strong><p>Microsoft authentication, Minecraft ownership, and offline player identities are managed by Refract.</p></div>
            <Link to="/account">Manage Minecraft accounts <ArrowRight size={14} /></Link>
          </section>

          <div className="vlyo-account-actions">
            <Button onClick={signOut} variant="outline"><LogOut size={15} /> Sign out of VLYO demo</Button>
            <Link to="/">Return to launcher <ArrowRight size={14} /></Link>
          </div>
        </div>
      ) : (
        <section className="vlyo-account-signed-out">
          <span><Info size={19} /></span>
          <div>
            <span className="vlyo-identity-eyebrow">OPTIONAL · DEMO ONLY</span>
            <h2>No VLYO demo account is signed in.</h2>
            <p>The launcher remains available. Sign in here only to preview the VLYO account experience.</p>
          </div>
          <Link className="vlyo-account-primary-link" to="/vlyo-auth">Sign in or create account <ArrowRight size={14} /></Link>
        </section>
      )}
    </div>
  )
}
