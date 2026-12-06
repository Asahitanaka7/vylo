import { useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
  Mail,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { BrandMark } from '../../components/brand/brand-mark'
import { Button } from '../../components/ui/button'
import { useIdentity } from '../../lib/identity/use-identity'
import { validateEmail, validatePassword } from '../../lib/identity/identity-services'

type AuthScreen = 'welcome' | 'login' | 'register' | 'forgot-password' | 'success'

function isAuthScreen(screen: string | undefined): screen is AuthScreen {
  return screen === 'welcome'
    || screen === 'login'
    || screen === 'register'
    || screen === 'forgot-password'
    || screen === 'success'
}

function GoogleButton({
  busy,
  label,
  onClick,
}: {
  busy: boolean
  label: string
  onClick: () => void
}) {
  return (
    <Button
      className="auth-google-button"
      disabled={busy}
      onClick={onClick}
      type="button"
      variant="secondary"
    >
      <span className="google-mark">G</span>
      {label}
    </Button>
  )
}

function AuthBrand() {
  return (
    <Link aria-label="VLYO home" className="auth-brand" to="/auth/welcome">
      <span className="auth-brand-mark"><BrandMark size={26} /></span>
      <span>VLYO</span>
    </Link>
  )
}

export function AuthPage() {
  const { screen: screenParam } = useParams()
  const screen = isAuthScreen(screenParam) ? screenParam : 'welcome'
  const location = useLocation()
  const navigate = useNavigate()
  const {
    account,
    isAuthenticated,
    persistenceError,
    registerWithEmail,
    requestPasswordReset,
    signInWithEmail,
    signInWithGoogle,
  } = useIdentity()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [rememberMe, setRememberMe] = useState(true)
  const [passwordVisible, setPasswordVisible] = useState(false)
  const [googleSelectionOpen, setGoogleSelectionOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const run = async (
    action: () => Promise<void>,
    destination: string,
    state?: { accountCreated: true },
  ) => {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await action()
      navigate(destination, state ? { state } : undefined)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The demo could not complete this action.')
    } finally {
      setBusy(false)
    }
  }

  const onEmailSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!validateEmail(email)) {
      setError('Enter a valid email address.')
      return
    }
    if (!validatePassword(password)) {
      setError('Use at least 8 characters, including at least one letter and one number.')
      return
    }
    if (screen === 'register') {
      if (name.trim().length < 2) {
        setError('Your display name must be at least 2 characters.')
        return
      }
      if (password !== confirmation) {
        setError('Those passwords do not match.')
        return
      }
      void run(
        () => registerWithEmail(email, name, password, rememberMe),
        '/auth/success',
        { accountCreated: true },
      )
      return
    }
    void run(() => signInWithEmail(email, password, rememberMe), '/')
  }

  const onGoogle = () => {
    setGoogleSelectionOpen(true)
  }

  const continueWithGoogleDemo = () => {
    setGoogleSelectionOpen(false)
    setBusy(true)
    setError('')
    void signInWithGoogle()
      .then((created) => {
        if (created) {
          navigate('/auth/success', { state: { accountCreated: true } })
        } else {
          navigate('/')
        }
      })
      .catch((reason: unknown) => {
        setError(reason instanceof Error ? reason.message : 'The demo could not select this account.')
        setGoogleSelectionOpen(true)
      })
      .finally(() => setBusy(false))
  }

  const onReset = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!validateEmail(email)) {
      setError('Enter a valid email address.')
      return
    }
    setBusy(true)
    setError('')
    setNotice('')
    void requestPasswordReset(email)
      .then(() => setNotice('Password reset is simulated. No email was sent and no password was changed.'))
      .catch((reason: unknown) => {
        setError(reason instanceof Error ? reason.message : 'The demo could not complete this action.')
      })
      .finally(() => setBusy(false))
  }

  if (busy) {
    return (
      <main className="auth-screen">
        <AuthBrand />
        <section aria-live="polite" className="auth-card auth-loading">
          <span className="auth-loading-icon"><LoaderCircle className="auth-spinner" size={23} /></span>
          <h1>One moment</h1>
          <p>Completing this demonstration flow locally.</p>
        </section>
        <AuthLegal />
      </main>
    )
  }

  if (googleSelectionOpen) {
    return (
      <main className="auth-screen">
        <AuthBrand />
        <section className="auth-card auth-google-selection">
          <button className="auth-back-link" onClick={() => setGoogleSelectionOpen(false)} type="button">
            <ArrowLeft size={14} /> Back
          </button>
          <span className="auth-form-icon"><UserRound size={19} /></span>
          <span className="identity-eyebrow">SIMULATED GOOGLE ACCOUNT SELECTION</span>
          <h1>Choose an account</h1>
          <p>This local preview does not open Google or verify an identity. Select a sample account to continue.</p>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="auth-google-choice" onClick={continueWithGoogleDemo} type="button">
            <span className="auth-success-avatar">A</span>
            <span><strong>Alex Morgan</strong><small>alex.google@example.com · Demo account</small></span>
            <ChevronRight size={16} />
          </button>
          <p className="auth-demo-note">No Google credentials, OAuth tokens, or real account data are requested or saved.</p>
        </section>
        <AuthLegal />
      </main>
    )
  }

  const accountCreated = location.state
    && typeof location.state === 'object'
    && 'accountCreated' in location.state
    && location.state.accountCreated === true

  if (screen === 'success' && !accountCreated) {
    return <Navigate replace to="/auth/welcome" />
  }

  return (
    <main className="auth-screen">
      <AuthBrand />
      {screen === 'success' ? (
        <section className="auth-card auth-success">
          <span className="auth-success-icon"><Check size={23} /></span>
          <span className="identity-eyebrow">ACCOUNT CREATED</span>
          <h1>Welcome to VLYO{account?.displayName ? `, ${account.displayName}` : ''}.</h1>
          <p>This browser stores demo account and player-profile details only. Passwords and tokens are never saved.</p>
          <div className="auth-success-summary">
            <span className="auth-success-avatar">{account?.displayName.slice(0, 1).toUpperCase() ?? 'V'}</span>
            <span><strong>{account?.displayName ?? 'VLYO account'}</strong><small>{account?.email ?? 'Demo identity'}</small></span>
            <span className="auth-success-state">DEMO</span>
          </div>
          {persistenceError && <p className="identity-storage-warning">Browser storage is unavailable; changes may not survive a refresh.</p>}
          <Button className="auth-submit" onClick={() => navigate('/')} variant="primary">
            Continue to VLYO <ArrowRight size={15} />
          </Button>
        </section>
      ) : screen === 'welcome' ? (
        <section className="auth-card auth-welcome">
          <span className="auth-welcome-symbol"><BrandMark size={29} /></span>
          <span className="identity-eyebrow">ONE ACCOUNT. YOUR WHOLE VLYO.</span>
          <h1>Welcome to VLYO</h1>
          <p>One VLYO account for your launcher, player identities, and the ecosystem ahead.</p>
          <GoogleButton busy={busy} label="Continue with Google · Demo" onClick={onGoogle} />
          <div className="auth-divider"><span>or continue with email</span></div>
          <Button className="auth-submit" onClick={() => navigate('/auth/register')} variant="primary">
            Create a VLYO account <ArrowRight size={15} />
          </Button>
          <p className="auth-switch-prompt">Already have an account? <Link to="/auth/login">Sign in</Link></p>
          {isAuthenticated && (
            <button className="auth-return-link" onClick={() => navigate('/')} type="button">
              Return to your signed-in demo
            </button>
          )}
        </section>
      ) : screen === 'forgot-password' ? (
        <section className="auth-card">
          <Link className="auth-back-link" to="/auth/login"><ArrowLeft size={14} /> Back to sign in</Link>
          <span className="auth-form-icon"><KeyRound size={19} /></span>
          <span className="identity-eyebrow">ACCOUNT RECOVERY</span>
          <h1>Forgot your password?</h1>
          <p>Enter your email to preview the recovery flow. No message will be sent in this demo.</p>
          <form className="auth-form" onSubmit={onReset}>
            <label className="auth-label" htmlFor="recovery-email">Email address</label>
            <div className="auth-input-wrap">
              <Mail aria-hidden="true" size={16} />
              <input
                autoComplete="email"
                autoFocus
                id="recovery-email"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
                type="email"
                value={email}
              />
            </div>
            {error && <p className="auth-error" role="alert">{error}</p>}
            {notice && <p className="auth-notice" role="status">{notice}</p>}
            <Button className="auth-submit" disabled={busy} type="submit" variant="primary">
              {busy ? 'Preparing demo…' : 'Continue'} <ArrowRight size={15} />
            </Button>
          </form>
        </section>
      ) : (
        <section className="auth-card">
          <Link className="auth-back-link" to="/auth/welcome"><ArrowLeft size={14} /> Back to VLYO</Link>
          <span className="auth-form-icon">{screen === 'register' ? <UserRound size={19} /> : <ShieldCheck size={19} />}</span>
          <span className="identity-eyebrow">{screen === 'register' ? 'CREATE YOUR IDENTITY' : 'YOUR VLYO ACCOUNT'}</span>
          <h1>{screen === 'register' ? 'Create your account' : 'Sign in to VLYO'}</h1>
          <p>{screen === 'register'
            ? 'A single demo identity for your VLYO services and Minecraft player profiles.'
            : 'Continue to your launcher and player identities.'}</p>
          <GoogleButton
            busy={busy}
            label={`${screen === 'register' ? 'Sign up' : 'Sign in'} with Google · Demo`}
            onClick={onGoogle}
          />
          <div className="auth-divider"><span>or use email</span></div>
          <form className="auth-form" onSubmit={onEmailSubmit}>
            {screen === 'register' && (
              <>
                <label className="auth-label" htmlFor="auth-name">Display name</label>
                <div className="auth-input-wrap">
                  <UserRound aria-hidden="true" size={16} />
                  <input
                    autoComplete="name"
                    id="auth-name"
                    onChange={(event) => setName(event.target.value)}
                    placeholder="How should VLYO address you?"
                    required
                    value={name}
                  />
                </div>
              </>
            )}
            <label className="auth-label" htmlFor="auth-email">Email address</label>
            <div className="auth-input-wrap">
              <Mail aria-hidden="true" size={16} />
              <input
                autoComplete="email"
                id="auth-email"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
                type="email"
                value={email}
              />
            </div>
            <label className="auth-label" htmlFor="auth-password">Password</label>
            <div className="auth-input-wrap">
              <KeyRound aria-hidden="true" size={16} />
              <input
                autoComplete={screen === 'register' ? 'new-password' : 'current-password'}
                id="auth-password"
                onChange={(event) => setPassword(event.target.value)}
                placeholder={screen === 'register' ? 'At least 8 characters' : 'Enter a demo password'}
                required
                type={passwordVisible ? 'text' : 'password'}
                value={password}
              />
              <button
                aria-label={passwordVisible ? 'Hide password' : 'Show password'}
                className="auth-password-toggle"
                onClick={() => setPasswordVisible((visible) => !visible)}
                type="button"
              >
                {passwordVisible ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            {screen === 'register' && (
              <>
                <label className="auth-label" htmlFor="auth-confirmation">Confirm password</label>
                <div className="auth-input-wrap">
                  <KeyRound aria-hidden="true" size={16} />
                  <input
                    autoComplete="new-password"
                    id="auth-confirmation"
                    onChange={(event) => setConfirmation(event.target.value)}
                    placeholder="Enter your password again"
                    required
                    type={passwordVisible ? 'text' : 'password'}
                    value={confirmation}
                  />
                </div>
              </>
            )}
            <div className="auth-form-options">
              <label className="auth-checkbox">
                <input
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                  type="checkbox"
                />
                Remember me on this device
              </label>
              {screen === 'login' && <Link to="/auth/forgot-password">Forgot password?</Link>}
            </div>
            {error && <p className="auth-error" role="alert">{error}</p>}
            <Button className="auth-submit" disabled={busy} type="submit" variant="primary">
              {screen === 'register' ? 'Create demo account' : 'Sign in'} <ArrowRight size={15} />
            </Button>
          </form>
          <p className="auth-switch-prompt">
            {screen === 'register' ? 'Already have a VLYO account?' : 'New to VLYO?'}
            {' '}<Link to={screen === 'register' ? '/auth/login' : '/auth/register'}>
              {screen === 'register' ? 'Sign in' : 'Create an account'}
            </Link>
          </p>
          <p className="auth-demo-note">
            Demo authentication only. Passwords are checked for form shape, never verified or saved.
          </p>
        </section>
      )}
      <AuthLegal />
    </main>
  )
}

function AuthLegal() {
  return (
    <footer className="auth-legal">
      <span><ShieldCheck size={13} /> DEMONSTRATION AUTHENTICATION</span>
      <span>No Google, Microsoft, or VLYO server is contacted.</span>
    </footer>
  )
}
