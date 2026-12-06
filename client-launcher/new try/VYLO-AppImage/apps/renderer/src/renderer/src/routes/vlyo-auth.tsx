import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useState, type FormEvent } from 'react'
import { ArrowRight, CheckCircle2, Fingerprint, Info, ShieldCheck, X } from '@/components/ui/Icon'
import { Button } from '@/components/ui/Button'
import { useVlyoIdentity } from '@/lib/vlyo-identity'
import './vlyo-identity.css'

type AuthMode = 'sign-in' | 'register' | 'recover'

export const Route = createFileRoute('/vlyo-auth')({
  component: VlyoAuthPage,
})

function VlyoAuthPage() {
  const navigate = useNavigate()
  const { persistenceError, register, signIn, signInWithGoogleDemo } = useVlyoIdentity()
  const [mode, setMode] = useState<AuthMode>('sign-in')
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [rememberSession, setRememberSession] = useState(true)
  const [googleDialogOpen, setGoogleDialogOpen] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode)
    setError('')
    setNotice('')
    setPassword('')
    setConfirmation('')
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setNotice('')

    if (mode === 'recover') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        setError('Enter a valid email address.')
        return
      }
      setNotice('Password recovery is a preview only. No email was sent and no password was changed.')
      return
    }

    if (mode === 'register' && password !== confirmation) {
      setError('Those passwords do not match.')
      return
    }

    try {
      if (mode === 'register') register(email, displayName, password, rememberSession)
      else signIn(email, password, rememberSession)
      setPassword('')
      setConfirmation('')
      void navigate({ to: '/vlyo-account' })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The local demo could not complete this action.')
    }
  }

  function continueWithGoogleDemo() {
    signInWithGoogleDemo()
    setGoogleDialogOpen(false)
    void navigate({ to: '/vlyo-account' })
  }

  return (
    <div className="vlyo-identity-page">
      <header className="vlyo-identity-heading">
        <div>
          <div className="vlyo-identity-breadcrumb"><span>VLYO IDENTITY</span><i>/</i> {mode === 'register' ? 'CREATE ACCOUNT' : mode === 'recover' ? 'RECOVERY' : 'SIGN IN'}</div>
          <h1>{mode === 'register' ? 'Create your VLYO account.' : mode === 'recover' ? 'Account recovery.' : 'Welcome to VLYO.'}</h1>
          <p>Optional ecosystem identity. Minecraft sign-in remains separate and available from the launcher.</p>
        </div>
        <span className="vlyo-identity-heading-icon"><Fingerprint size={19} /></span>
      </header>

      <section className="vlyo-auth-layout">
        <div className="vlyo-auth-panel">
          <div className="vlyo-auth-tabs" aria-label="VLYO account options">
            <button aria-pressed={mode === 'sign-in'} onClick={() => changeMode('sign-in')} type="button">Sign in</button>
            <button aria-pressed={mode === 'register'} onClick={() => changeMode('register')} type="button">Create account</button>
          </div>

          <div className="vlyo-auth-title">
            <span className="vlyo-identity-eyebrow">{mode === 'register' ? 'LOCAL DEMO REGISTRATION' : mode === 'recover' ? 'DEMO ACCOUNT RECOVERY' : 'OPTIONAL VLYO ACCOUNT'}</span>
            <h2>{mode === 'register' ? 'Create a local demo identity' : mode === 'recover' ? 'Request a recovery email' : 'Sign in to your demo account'}</h2>
            <p>{mode === 'register'
              ? 'Your account name and email stay in this app’s local demo storage.'
              : mode === 'recover'
                ? 'This preview does not have an email service or password reset backend.'
                : 'This account does not control Minecraft authentication or launcher access.'}</p>
          </div>

          <form className="vlyo-auth-form" onSubmit={submit}>
            {mode === 'register' && (
              <label>
                <span>Display name</span>
                <input autoComplete="nickname" maxLength={40} onChange={(event) => setDisplayName(event.target.value)} required value={displayName} />
              </label>
            )}
            <label>
              <span>Email address</span>
              <input autoComplete="email" onChange={(event) => setEmail(event.target.value)} required type="email" value={email} />
            </label>
            {mode !== 'recover' && (
              <label>
                <span>Password <small>format only · never use a real password</small></span>
                <input
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Use a placeholder only"
                  required
                  type="password"
                  value={password}
                />
              </label>
            )}
            {mode === 'register' && (
              <label>
                <span>Confirm password</span>
                <input autoComplete="new-password" onChange={(event) => setConfirmation(event.target.value)} required type="password" value={confirmation} />
              </label>
            )}
            {mode !== 'recover' && (
              <label className="vlyo-auth-remember">
                <input checked={rememberSession} onChange={(event) => setRememberSession(event.target.checked)} type="checkbox" />
                <span>Keep this demo account signed in on this device</span>
              </label>
            )}

            {error && <p className="vlyo-identity-message is-error" role="alert">{error}</p>}
            {notice && <p className="vlyo-identity-message is-success" role="status">{notice}</p>}
            {persistenceError && <p className="vlyo-identity-message is-warning" role="status">{persistenceError}</p>}

            <Button className="vlyo-auth-submit" type="submit" variant="primary">
              {mode === 'register' ? 'Create local demo account' : mode === 'recover' ? 'Preview recovery request' : 'Sign in'}
              <ArrowRight size={15} />
            </Button>
          </form>

          <div className="vlyo-auth-separator"><span>OR</span></div>
          <Button className="vlyo-auth-google" onClick={() => setGoogleDialogOpen(true)} variant="outline">
            <span className="vlyo-google-mark" aria-hidden="true">G</span>
            Continue with Google <small>DEMO</small>
          </Button>

          <div className="vlyo-auth-links">
            {mode === 'recover'
              ? <button onClick={() => changeMode('sign-in')} type="button">Back to sign in</button>
              : <button onClick={() => changeMode('recover')} type="button">Forgot password?</button>}
            <Link to="/vlyo-account">VLYO account settings <ArrowRight size={13} /></Link>
          </div>

          <p className="vlyo-auth-disclaimer"><Info size={14} /> Demo only. Use placeholder credentials; no account is verified and no password is stored or sent. Email is saved only as local demo profile data.</p>
        </div>

        <aside className="vlyo-auth-aside">
          <span className="vlyo-auth-aside-icon"><ShieldCheck size={18} /></span>
          <span className="vlyo-identity-eyebrow">IDENTITY BOUNDARIES</span>
          <h2>One launcher. Separate accounts.</h2>
          <ul>
            <li><CheckCircle2 size={15} /><span>VLYO identity is optional and demo-only.</span></li>
            <li><CheckCircle2 size={15} /><span>Minecraft and Microsoft sign-in stay in Refract’s account manager.</span></li>
            <li><CheckCircle2 size={15} /><span>Signing out here never signs you out of Minecraft.</span></li>
          </ul>
          <Link to="/account">Manage Minecraft accounts <ArrowRight size={14} /></Link>
          <Link className="vlyo-auth-home-link" to="/">Return to launcher <ArrowRight size={14} /></Link>
        </aside>
      </section>

      {googleDialogOpen && (
        <div className="vlyo-identity-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setGoogleDialogOpen(false)
        }}>
          <section aria-labelledby="vlyo-google-title" aria-modal="true" className="vlyo-google-dialog" role="dialog">
            <button aria-label="Close demo account selection" className="vlyo-dialog-close" onClick={() => setGoogleDialogOpen(false)} type="button"><X size={15} /></button>
            <span className="vlyo-identity-eyebrow">SIMULATED GOOGLE ACCOUNT SELECTION</span>
            <h2 id="vlyo-google-title">Continue with a sample identity?</h2>
            <p>No Google page opens, no OAuth runs, and no Google account is verified.</p>
            <button className="vlyo-google-sample" onClick={continueWithGoogleDemo} type="button">
              <span className="vlyo-google-avatar">A</span>
              <span><strong>Alex Morgan</strong><small>alex.google@example.com · Demo identity</small></span>
              <ArrowRight size={15} />
            </button>
            <Button onClick={() => setGoogleDialogOpen(false)} variant="outline">Cancel</Button>
          </section>
        </div>
      )}
    </div>
  )
}
