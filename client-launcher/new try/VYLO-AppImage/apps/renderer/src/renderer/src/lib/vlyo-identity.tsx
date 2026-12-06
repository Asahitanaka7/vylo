import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react'

export interface VlyoDemoAccount {
  id: string
  email: string
  displayName: string
  loginMethod: 'email' | 'google-demo'
  createdAt: string
}

interface VlyoIdentitySnapshot {
  version: 1
  accounts: VlyoDemoAccount[]
  activeAccountId: string | null
  rememberSession: boolean
}

interface VlyoIdentityContextValue {
  account: VlyoDemoAccount | null
  persistenceError: string | null
  signIn: (email: string, password: string, rememberSession: boolean) => void
  register: (email: string, displayName: string, password: string, rememberSession: boolean) => void
  signInWithGoogleDemo: () => void
  signOut: () => void
  updateDisplayName: (displayName: string) => void
}

const storageKey = 'vlyo.refract.identity-demo.v1'
const emptySnapshot: VlyoIdentitySnapshot = {
  version: 1,
  accounts: [],
  activeAccountId: null,
  rememberSession: false,
}

const VlyoIdentityContext = createContext<VlyoIdentityContextValue | null>(null)

function isDemoAccount(value: unknown): value is VlyoDemoAccount {
  if (!value || typeof value !== 'object') return false
  const account = value as VlyoDemoAccount
  return typeof account.id === 'string'
    && validateEmail(account.email)
    && account.email === normalizeEmail(account.email)
    && typeof account.displayName === 'string'
    && account.displayName.trim().length >= 2
    && (account.loginMethod === 'email' || account.loginMethod === 'google-demo')
    && typeof account.createdAt === 'string'
    && Number.isFinite(Date.parse(account.createdAt))
}

function loadSnapshot(): { snapshot: VlyoIdentitySnapshot; error: string | null } {
  try {
    const stored = window.localStorage.getItem(storageKey)
    if (!stored) return { snapshot: emptySnapshot, error: null }

    const parsed: unknown = JSON.parse(stored)
    if (!parsed || typeof parsed !== 'object') throw new Error('Stored identity data is not an object.')

    const candidate = parsed as VlyoIdentitySnapshot
    if (
      candidate.version !== 1
      || !Array.isArray(candidate.accounts)
      || !candidate.accounts.every(isDemoAccount)
      || !(candidate.activeAccountId === null || typeof candidate.activeAccountId === 'string')
      || typeof candidate.rememberSession !== 'boolean'
    ) {
      throw new Error('Stored identity data does not match the current demo format.')
    }

    const accountIds = new Set(candidate.accounts.map((account) => account.id))
    if (accountIds.size !== candidate.accounts.length) {
      throw new Error('Stored VLYO demo accounts contain duplicate identifiers.')
    }
    if (candidate.activeAccountId && !accountIds.has(candidate.activeAccountId)) {
      throw new Error('The saved VLYO demo session refers to a missing account.')
    }

    return {
      snapshot: {
        ...candidate,
        accounts: candidate.accounts.map((account) => ({
          id: account.id,
          email: account.email,
          displayName: account.displayName,
          loginMethod: account.loginMethod,
          createdAt: account.createdAt,
        })),
        activeAccountId: candidate.rememberSession ? candidate.activeAccountId : null,
      },
      error: null,
    }
  } catch (error) {
    console.error('Unable to load VLYO demo identity data.', error)
    return {
      snapshot: emptySnapshot,
      error: 'Saved VLYO demo data could not be read. Changes will be kept only for this session.',
    }
  }
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase()
}

function validateEmail(email: unknown): email is string {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
}

function validateDemoPassword(password: string) {
  return password.length >= 8 && /[A-Za-z]/.test(password) && /\d/.test(password)
}

function makeAccount(email: string, displayName: string, loginMethod: VlyoDemoAccount['loginMethod']) {
  return {
    id: `vlyo-demo-${crypto.randomUUID()}`,
    email: normalizeEmail(email),
    displayName: displayName.trim(),
    loginMethod,
    createdAt: new Date().toISOString(),
  } satisfies VlyoDemoAccount
}

export function VlyoIdentityProvider({ children }: PropsWithChildren) {
  const [loaded] = useState(loadSnapshot)
  const [snapshot, setSnapshot] = useState(loaded.snapshot)
  const [persistenceError, setPersistenceError] = useState(loaded.error)

  const save = useCallback((next: VlyoIdentitySnapshot) => {
    setSnapshot(next)
    try {
      window.localStorage.setItem(storageKey, JSON.stringify({
        version: 1,
        accounts: next.accounts.map((account) => ({
          id: account.id,
          email: account.email,
          displayName: account.displayName,
          loginMethod: account.loginMethod,
          createdAt: account.createdAt,
        })),
        activeAccountId: next.rememberSession ? next.activeAccountId : null,
        rememberSession: next.rememberSession,
      }))
      setPersistenceError(null)
    } catch (error) {
      console.error('Unable to save VLYO demo identity data.', error)
      setPersistenceError('Browser storage is unavailable. VLYO demo changes will not survive a restart.')
    }
  }, [])

  const signIn = useCallback((email: string, password: string, rememberSession: boolean) => {
    if (!validateEmail(email) || !validateDemoPassword(password)) {
      throw new Error('Enter a valid email and a password with at least 8 characters, including a letter and a number.')
    }
    const account = snapshot.accounts.find((item) => item.email === normalizeEmail(email))
    if (!account) throw new Error('No local VLYO demo account was found for this email. Create one first.')

    save({ ...snapshot, activeAccountId: account.id, rememberSession })
  }, [save, snapshot])

  const register = useCallback((
    email: string,
    displayName: string,
    password: string,
    rememberSession: boolean,
  ) => {
    if (!validateEmail(email)) throw new Error('Enter a valid email address.')
    if (displayName.trim().length < 2) throw new Error('Your display name must be at least 2 characters.')
    if (!validateDemoPassword(password)) {
      throw new Error('Use at least 8 characters, including at least one letter and one number.')
    }
    if (snapshot.accounts.some((item) => item.email === normalizeEmail(email))) {
      throw new Error('A local VLYO demo account already exists for this email. Sign in instead.')
    }

    const account = makeAccount(email, displayName, 'email')
    save({
      ...snapshot,
      accounts: [...snapshot.accounts, account],
      activeAccountId: account.id,
      rememberSession,
    })
  }, [save, snapshot])

  const signInWithGoogleDemo = useCallback(() => {
    const email = 'alex.google@example.com'
    const existing = snapshot.accounts.find((item) => item.email === email)
    const account = existing ?? makeAccount(email, 'Alex Morgan', 'google-demo')
    save({
      ...snapshot,
      accounts: existing ? snapshot.accounts : [...snapshot.accounts, account],
      activeAccountId: account.id,
      rememberSession: true,
    })
  }, [save, snapshot])

  const signOut = useCallback(() => {
    save({ ...snapshot, activeAccountId: null, rememberSession: false })
  }, [save, snapshot])

  const updateDisplayName = useCallback((displayName: string) => {
    const nextName = displayName.trim()
    if (nextName.length < 2) throw new Error('Your display name must be at least 2 characters.')
    if (!snapshot.activeAccountId) throw new Error('Sign in to edit your VLYO demo account.')

    save({
      ...snapshot,
      accounts: snapshot.accounts.map((account) => (
        account.id === snapshot.activeAccountId ? { ...account, displayName: nextName } : account
      )),
    })
  }, [save, snapshot])

  const value = useMemo(() => ({
    account: snapshot.accounts.find((item) => item.id === snapshot.activeAccountId) ?? null,
    persistenceError,
    signIn,
    register,
    signInWithGoogleDemo,
    signOut,
    updateDisplayName,
  }), [
    snapshot,
    persistenceError,
    signIn,
    register,
    signInWithGoogleDemo,
    signOut,
    updateDisplayName,
  ])

  return <VlyoIdentityContext.Provider value={value}>{children}</VlyoIdentityContext.Provider>
}

export function useVlyoIdentity() {
  const context = useContext(VlyoIdentityContext)
  if (!context) throw new Error('useVlyoIdentity must be used inside VlyoIdentityProvider.')
  return context
}
