import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react'
import type {
  IdentitySnapshot,
  OfflineProfileInput,
  PlayerProfile,
  PlayerProfileChanges,
  VlyoAccount,
} from '../../types/identity'
import { useDemo } from '../use-demo'
import { IdentityContext } from './identity-context'
import {
  IdentityServiceError,
  LocalAccountSwitchingService,
  LocalMinecraftProfileService,
  LocalPlayerIdentityManager,
  MockGoogleOAuthProvider,
  MockMicrosoftAuthenticationProvider,
  MockVlyoAuthenticationService,
  demoAvatarColors,
  isModLoader,
  normalizeEmail,
  validateMinecraftUsername,
} from './identity-services'

const storageKey = 'vlyo.identity.demo.v1'
const authenticationService = new MockVlyoAuthenticationService(new MockGoogleOAuthProvider())
const microsoftProvider = new MockMicrosoftAuthenticationProvider()
const minecraftProfileService = new LocalMinecraftProfileService()
const playerIdentityManager = new LocalPlayerIdentityManager()
const accountSwitchingService = new LocalAccountSwitchingService()
function createSeedSnapshot(): IdentitySnapshot {
  const accountId = 'vlyo-demo-alex'
  return {
    version: 1,
    accounts: [{
      id: accountId,
      email: 'alex@vlyo.demo',
      displayName: 'Alex Morgan',
      loginMethod: 'google',
      createdAt: '2026-10-12T10:00:00.000Z',
    }],
    profiles: [
      {
        id: 'player-alexpvp',
        ownerAccountId: accountId,
        username: 'AlexPvP',
        displayName: 'AlexPvP',
        accountType: 'microsoft',
        uuid: '34c54842-70dd-4c54-a014-94bc3edbb4d7',
        avatarColor: demoAvatarColors[0],
        favoriteVersion: '1.21.1',
        preferredModloader: 'Fabric',
        preferredGameSettings: { resolution: '1600 × 900', memoryGb: 4, fullscreen: false },
        createdAt: '2026-10-12T10:02:00.000Z',
        lastPlayedAt: '2026-11-21T18:42:00.000Z',
        totalPlaytimeMinutes: 1104,
      },
      {
        id: 'player-alex-offline',
        ownerAccountId: accountId,
        username: 'Alex_Offline',
        displayName: 'Alex Offline',
        accountType: 'offline',
        uuid: null,
        avatarColor: demoAvatarColors[2],
        favoriteVersion: '1.20.4',
        preferredModloader: 'Vanilla',
        preferredGameSettings: { resolution: '1600 × 900', memoryGb: 3, fullscreen: false },
        createdAt: '2026-10-14T12:15:00.000Z',
        lastPlayedAt: '2026-11-19T15:20:00.000Z',
        totalPlaytimeMinutes: 372,
      },
      {
        id: 'player-alex-creative',
        ownerAccountId: accountId,
        username: 'AlexCreative',
        displayName: 'Alex Creative',
        accountType: 'offline',
        uuid: null,
        avatarColor: demoAvatarColors[4],
        favoriteVersion: '1.21.1',
        preferredModloader: 'NeoForge',
        preferredGameSettings: { resolution: '1920 × 1080', memoryGb: 6, fullscreen: true },
        createdAt: '2026-10-20T08:30:00.000Z',
        lastPlayedAt: null,
        totalPlaytimeMinutes: 0,
      },
    ],
    authenticatedAccountId: accountId,
    rememberSession: true,
    activePlayerIds: { [accountId]: 'player-alexpvp' },
  }
}

function isAccount(value: unknown): value is VlyoAccount {
  if (!value || typeof value !== 'object') return false
  const account = value as VlyoAccount
  return typeof account.id === 'string'
    && typeof account.email === 'string'
    && typeof account.displayName === 'string'
    && (account.loginMethod === 'email' || account.loginMethod === 'google')
    && typeof account.createdAt === 'string'
}

function isPlayerProfile(value: unknown): value is PlayerProfile {
  if (!value || typeof value !== 'object') return false
  const profile = value as PlayerProfile
  const settings = profile.preferredGameSettings
  return typeof profile.id === 'string'
    && typeof profile.ownerAccountId === 'string'
    && typeof profile.username === 'string'
    && validateMinecraftUsername(profile.username)
    && typeof profile.displayName === 'string'
    && (profile.accountType === 'offline' || profile.accountType === 'microsoft')
    && (profile.uuid === null || typeof profile.uuid === 'string')
    && (profile.accountType !== 'offline' || profile.uuid === null)
    && demoAvatarColors.some((color) => color === profile.avatarColor)
    && typeof profile.favoriteVersion === 'string'
    && isModLoader(profile.preferredModloader)
    && Boolean(settings)
    && typeof settings.resolution === 'string'
    && Number.isFinite(settings.memoryGb)
    && typeof settings.fullscreen === 'boolean'
    && typeof profile.createdAt === 'string'
    && (profile.lastPlayedAt === null || typeof profile.lastPlayedAt === 'string')
    && Number.isFinite(profile.totalPlaytimeMinutes)
}

function loadSnapshot(): IdentitySnapshot {
  try {
    const stored = localStorage.getItem(storageKey)
    if (!stored) return createSeedSnapshot()
    const parsed: unknown = JSON.parse(stored)
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Stored identity data is not an object.')
    }
    const candidate = parsed as IdentitySnapshot
    if (
      candidate.version !== 1
      || !Array.isArray(candidate.accounts)
      || !candidate.accounts.every(isAccount)
      || !Array.isArray(candidate.profiles)
      || !candidate.profiles.every(isPlayerProfile)
      || !(candidate.authenticatedAccountId === null || typeof candidate.authenticatedAccountId === 'string')
      || typeof candidate.rememberSession !== 'boolean'
      || !candidate.activePlayerIds
      || typeof candidate.activePlayerIds !== 'object'
    ) {
      throw new Error('Stored identity data did not match the current demo format.')
    }
    const accountIds = new Set(candidate.accounts.map((account) => account.id))
    if (candidate.authenticatedAccountId && !accountIds.has(candidate.authenticatedAccountId)) {
      throw new Error('The saved VLYO session refers to an account that no longer exists.')
    }
    return {
      ...candidate,
      authenticatedAccountId: candidate.rememberSession ? candidate.authenticatedAccountId : null,
      profiles: candidate.profiles.filter((profile) => accountIds.has(profile.ownerAccountId)),
    }
  } catch (error) {
    console.error('Unable to load VLYO demo identity data. Starting with sample identities.', error)
    return createSeedSnapshot()
  }
}

function serializeSnapshot(snapshot: IdentitySnapshot) {
  return JSON.stringify({
    version: 1,
    accounts: snapshot.accounts.map(({ id, email, displayName, loginMethod, createdAt }) => ({
      id,
      email,
      displayName,
      loginMethod,
      createdAt,
    })),
    profiles: snapshot.profiles.map((profile) => ({
      id: profile.id,
      ownerAccountId: profile.ownerAccountId,
      username: profile.username,
      displayName: profile.displayName,
      accountType: profile.accountType,
      uuid: profile.uuid,
      avatarColor: profile.avatarColor,
      favoriteVersion: profile.favoriteVersion,
      preferredModloader: profile.preferredModloader,
      preferredGameSettings: profile.preferredGameSettings,
      createdAt: profile.createdAt,
      lastPlayedAt: profile.lastPlayedAt,
      totalPlaytimeMinutes: profile.totalPlaytimeMinutes,
    })),
    authenticatedAccountId: snapshot.rememberSession
      ? snapshot.authenticatedAccountId
      : null,
    rememberSession: snapshot.rememberSession,
    activePlayerIds: snapshot.activePlayerIds,
  } satisfies IdentitySnapshot)
}

function getDefaultPlayerId(snapshot: IdentitySnapshot, accountId: string) {
  return snapshot.profiles.find((profile) => profile.ownerAccountId === accountId)?.id ?? null
}

export function IdentityProvider({ children }: PropsWithChildren) {
  const { notify } = useDemo()
  const [snapshot, setSnapshot] = useState(loadSnapshot)
  const [persistenceError, setPersistenceError] = useState(false)
  const snapshotRef = useRef(snapshot)
  const account = snapshot.accounts.find(
    (item) => item.id === snapshot.authenticatedAccountId,
  ) ?? null
  const playerProfiles = useMemo(
    () => account
      ? snapshot.profiles.filter((profile) => profile.ownerAccountId === account.id)
      : [],
    [snapshot.profiles, account],
  )
  const activePlayerId = account ? snapshot.activePlayerIds[account.id] : null
  const activePlayer = playerProfiles.find((profile) => profile.id === activePlayerId) ?? null

  const updateSnapshot = useCallback((
    update: (current: IdentitySnapshot) => IdentitySnapshot,
  ) => {
    const next = update(snapshotRef.current)
    snapshotRef.current = next
    setSnapshot(next)
    try {
      localStorage.setItem(storageKey, serializeSnapshot(next))
      setPersistenceError(false)
    } catch (error) {
      console.error('Unable to save VLYO demo identity data in this browser.', error)
      setPersistenceError(true)
    }
  }, [])

  const signInWithEmail = useCallback(async (
    email: string,
    password: string,
    rememberMe: boolean,
  ) => {
    const signedInAccount = await authenticationService.signInWithEmail(
      email,
      password,
      snapshot.accounts,
    )
    updateSnapshot((current) => ({
      ...current,
      authenticatedAccountId: signedInAccount.id,
      rememberSession: rememberMe,
      activePlayerIds: current.activePlayerIds[signedInAccount.id] !== undefined
        ? current.activePlayerIds
        : { ...current.activePlayerIds, [signedInAccount.id]: getDefaultPlayerId(current, signedInAccount.id) },
    }))
  }, [snapshot.accounts, updateSnapshot])

  const registerWithEmail = useCallback(async (
    email: string,
    displayName: string,
    password: string,
    rememberMe: boolean,
  ) => {
    const newAccount = await authenticationService.registerWithEmail(
      email,
      displayName,
      password,
      snapshot.accounts,
    )
    updateSnapshot((current) => ({
      ...current,
      accounts: [...current.accounts, newAccount],
      authenticatedAccountId: newAccount.id,
      rememberSession: rememberMe,
      activePlayerIds: { ...current.activePlayerIds, [newAccount.id]: null },
    }))
  }, [snapshot.accounts, updateSnapshot])

  const signInWithGoogle = useCallback(async () => {
    const knownAccount = snapshot.accounts.some(
      (item) => normalizeEmail(item.email) === 'alex.google@example.com',
    )
    const googleAccount = await authenticationService.signInWithGoogle(snapshot.accounts)
    updateSnapshot((current) => {
      const exists = current.accounts.some((item) => item.id === googleAccount.id)
      return {
        ...current,
        accounts: exists ? current.accounts : [...current.accounts, googleAccount],
        authenticatedAccountId: googleAccount.id,
        rememberSession: true,
        activePlayerIds: current.activePlayerIds[googleAccount.id] !== undefined
          ? current.activePlayerIds
          : { ...current.activePlayerIds, [googleAccount.id]: getDefaultPlayerId(current, googleAccount.id) },
      }
    })
    return !knownAccount
  }, [snapshot.accounts, updateSnapshot])

  const requestPasswordReset = useCallback((email: string) => (
    authenticationService.requestPasswordReset(email)
  ), [])

  const signOut = useCallback(async () => {
    await authenticationService.signOut()
    updateSnapshot((current) => ({
      ...current,
      authenticatedAccountId: null,
      rememberSession: true,
    }))
  }, [updateSnapshot])

  const switchAccount = useCallback((accountId: string) => {
    const nextAccountId = accountSwitchingService.switchAccount(accountId, snapshot.accounts)
    updateSnapshot((current) => ({
      ...current,
      authenticatedAccountId: nextAccountId,
      rememberSession: true,
      activePlayerIds: current.activePlayerIds[nextAccountId] !== undefined
        ? current.activePlayerIds
        : { ...current.activePlayerIds, [nextAccountId]: getDefaultPlayerId(current, nextAccountId) },
    }))
  }, [snapshot.accounts, updateSnapshot])

  const updateAccountDisplayName = useCallback((displayName: string) => {
    const nextName = displayName.trim()
    if (nextName.length < 2) {
      throw new IdentityServiceError('Your display name must be at least 2 characters.')
    }
    if (!account) throw new IdentityServiceError('Sign in to update your VLYO account.')
    updateSnapshot((current) => ({
      ...current,
      accounts: current.accounts.map((item) => (
        item.id === account.id ? { ...item, displayName: nextName } : item
      )),
    }))
  }, [account, updateSnapshot])

  const ensureUsernameAvailable = useCallback((
    username: string,
    exceptProfileId?: string,
  ) => {
    if (!validateMinecraftUsername(username)) {
      throw new IdentityServiceError('Minecraft usernames must be 3–16 characters and use only letters, numbers, or underscores.')
    }
    if (playerProfiles.some((profile) => (
      profile.id !== exceptProfileId
      && profile.username.toLowerCase() === username.trim().toLowerCase()
    ))) {
      throw new IdentityServiceError('This VLYO account already has a player profile with that username.')
    }
  }, [playerProfiles])

  const createOfflineProfile = useCallback((input: OfflineProfileInput) => {
    if (!account) throw new IdentityServiceError('Sign in to add a Minecraft player profile.')
    ensureUsernameAvailable(input.username)
    const profile = minecraftProfileService.createOfflineProfile(account.id, input)
    updateSnapshot((current) => ({
      ...current,
      profiles: [...current.profiles, profile],
      activePlayerIds: { ...current.activePlayerIds, [account.id]: profile.id },
    }))
    notify(`Offline profile ${profile.username} was added to this VLYO account.`, 'success')
    return profile
  }, [account, ensureUsernameAvailable, notify, updateSnapshot])

  const connectMicrosoftAccount = useCallback(async (username: string) => {
    if (!account) throw new IdentityServiceError('Sign in to connect a Minecraft account.')
    ensureUsernameAvailable(username)
    const input = await microsoftProvider.connectDemoPlayer(username.trim())
    const profile = minecraftProfileService.createMicrosoftProfile(account.id, input)
    updateSnapshot((current) => ({
      ...current,
      profiles: [...current.profiles, profile],
      activePlayerIds: { ...current.activePlayerIds, [account.id]: profile.id },
    }))
    notify('Microsoft account connection simulated. No sign-in or ownership verification took place.', 'success')
    return profile
  }, [account, ensureUsernameAvailable, notify, updateSnapshot])

  const updatePlayerProfile = useCallback((
    profileId: string,
    changes: PlayerProfileChanges,
  ) => {
    if (!account) throw new IdentityServiceError('Sign in to update a player profile.')
    const profile = playerProfiles.find((item) => item.id === profileId)
    if (!profile) throw new IdentityServiceError('This player profile is not available.')
    if (changes.username) ensureUsernameAvailable(changes.username, profile.id)
    const nextProfile = minecraftProfileService.updateProfile(profile, changes)
    updateSnapshot((current) => ({
      ...current,
      profiles: current.profiles.map((item) => (
        item.id === profile.id ? nextProfile : item
      )),
    }))
    notify(`${profile.username} profile details updated.`, 'success')
  }, [account, ensureUsernameAvailable, notify, playerProfiles, updateSnapshot])

  const deletePlayerProfile = useCallback((profileId: string) => {
    if (!account) throw new IdentityServiceError('Sign in to remove a player profile.')
    const profile = playerProfiles.find((item) => item.id === profileId)
    if (!profile) throw new IdentityServiceError('This player profile is not available.')
    updateSnapshot((current) => {
      const nextProfiles = current.profiles.filter((item) => item.id !== profile.id)
      const nextActiveId = current.activePlayerIds[account.id] === profile.id
        ? nextProfiles.find((item) => item.ownerAccountId === account.id)?.id ?? null
        : current.activePlayerIds[account.id] ?? null
      return {
        ...current,
        profiles: nextProfiles,
        activePlayerIds: { ...current.activePlayerIds, [account.id]: nextActiveId },
      }
    })
    notify(
      profile.accountType === 'microsoft'
        ? 'The mock-linked Microsoft player was disconnected from this demo.'
        : 'Offline player profile removed from this browser.',
      'success',
    )
  }, [account, notify, playerProfiles, updateSnapshot])

  const selectPlayer = useCallback((profileId: string) => {
    if (!account) throw new IdentityServiceError('Sign in to switch Minecraft players.')
    const nextPlayerId = playerIdentityManager.setActivePlayer(
      account.id,
      profileId,
      playerProfiles,
    )
    updateSnapshot((current) => ({
      ...current,
      activePlayerIds: { ...current.activePlayerIds, [account.id]: nextPlayerId },
    }))
    const selected = playerProfiles.find((profile) => profile.id === nextPlayerId)
    notify(`Active Minecraft player: ${selected?.username ?? 'updated'}.`)
  }, [account, notify, playerProfiles, updateSnapshot])

  const value = useMemo(() => ({
    accounts: snapshot.accounts,
    account,
    playerProfiles,
    activePlayer,
    isAuthenticated: Boolean(account),
    persistenceError,
    signInWithEmail,
    registerWithEmail,
    signInWithGoogle,
    requestPasswordReset,
    signOut,
    switchAccount,
    updateAccountDisplayName,
    createOfflineProfile,
    connectMicrosoftAccount,
    updatePlayerProfile,
    deletePlayerProfile,
    selectPlayer,
  }), [
    snapshot.accounts,
    account,
    playerProfiles,
    activePlayer,
    persistenceError,
    signInWithEmail,
    registerWithEmail,
    signInWithGoogle,
    requestPasswordReset,
    signOut,
    switchAccount,
    updateAccountDisplayName,
    createOfflineProfile,
    connectMicrosoftAccount,
    updatePlayerProfile,
    deletePlayerProfile,
    selectPlayer,
  ])

  return <IdentityContext.Provider value={value}>{children}</IdentityContext.Provider>
}
