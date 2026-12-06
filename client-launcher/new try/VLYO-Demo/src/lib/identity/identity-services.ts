import type { ModLoader } from '../../types/domain'
import type {
  MinecraftAccountType,
  MicrosoftProfileInput,
  OfflineProfileInput,
  PlayerProfile,
  ProviderIdentity,
  VlyoAccount,
  VlyoLoginMethod,
} from '../../types/identity'

export const demoAvatarColors = [
  '#6f8db6',
  '#8a795f',
  '#6b8f7a',
  '#9a7180',
  '#718d91',
  '#8277a0',
] as const

export const minecraftUsernamePattern = /^[A-Za-z0-9_]{3,16}$/

export class IdentityServiceError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'IdentityServiceError'
  }
}

function createId(prefix: string) {
  return `${prefix}-${crypto.randomUUID()}`
}

function waitForDemoResponse() {
  return new Promise<void>((resolve) => window.setTimeout(resolve, 420))
}

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase()
}

export function validateMinecraftUsername(username: string) {
  return minecraftUsernamePattern.test(username)
}

export function validatePassword(password: string) {
  return password.length >= 8 && /[A-Za-z]/.test(password) && /\d/.test(password)
}

export function validateEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
}

export interface GoogleOAuthProvider {
  selectDemoIdentity(): Promise<ProviderIdentity>
}

export interface VlyoAuthenticationService {
  signInWithEmail(email: string, password: string, accounts: VlyoAccount[]): Promise<VlyoAccount>
  registerWithEmail(email: string, displayName: string, password: string, accounts: VlyoAccount[]): Promise<VlyoAccount>
  signInWithGoogle(accounts: VlyoAccount[]): Promise<VlyoAccount>
  requestPasswordReset(email: string): Promise<void>
  signOut(): Promise<void>
}

export class MockGoogleOAuthProvider implements GoogleOAuthProvider {
  async selectDemoIdentity(): Promise<ProviderIdentity> {
    await waitForDemoResponse()
    return {
      email: 'alex.google@example.com',
      displayName: 'Alex Morgan',
      provider: 'google',
    }
  }
}

export class MockVlyoAuthenticationService implements VlyoAuthenticationService {
  private readonly googleProvider: GoogleOAuthProvider

  constructor(googleProvider: GoogleOAuthProvider) {
    this.googleProvider = googleProvider
  }

  async signInWithEmail(
    email: string,
    password: string,
    accounts: VlyoAccount[],
  ): Promise<VlyoAccount> {
    await waitForDemoResponse()
    if (!validateEmail(email) || !validatePassword(password)) {
      throw new IdentityServiceError('Enter a valid email and a password with at least 8 characters, including a letter and a number.')
    }
    const account = accounts.find((item) => normalizeEmail(item.email) === normalizeEmail(email))
    if (!account) {
      throw new IdentityServiceError('No demo VLYO account was found for this email. Create a demo account first.')
    }
    return account
  }

  async registerWithEmail(
    email: string,
    displayName: string,
    password: string,
    accounts: VlyoAccount[],
  ): Promise<VlyoAccount> {
    await waitForDemoResponse()
    if (!validateEmail(email)) {
      throw new IdentityServiceError('Enter a valid email address.')
    }
    if (displayName.trim().length < 2) {
      throw new IdentityServiceError('Your display name must be at least 2 characters.')
    }
    if (!validatePassword(password)) {
      throw new IdentityServiceError('Use at least 8 characters, including at least one letter and one number.')
    }
    if (accounts.some((item) => normalizeEmail(item.email) === normalizeEmail(email))) {
      throw new IdentityServiceError('A demo account with this email already exists. Sign in instead.')
    }
    return {
      id: createId('vlyo'),
      email: normalizeEmail(email),
      displayName: displayName.trim(),
      loginMethod: 'email' satisfies VlyoLoginMethod,
      createdAt: new Date().toISOString(),
    }
  }

  async signInWithGoogle(accounts: VlyoAccount[]): Promise<VlyoAccount> {
    const identity = await this.googleProvider.selectDemoIdentity()
    const existing = accounts.find(
      (item) => normalizeEmail(item.email) === normalizeEmail(identity.email),
    )
    return existing ?? {
      id: createId('vlyo'),
      email: normalizeEmail(identity.email),
      displayName: identity.displayName,
      loginMethod: identity.provider,
      createdAt: new Date().toISOString(),
    }
  }

  async requestPasswordReset(email: string) {
    await waitForDemoResponse()
    if (!validateEmail(email)) {
      throw new IdentityServiceError('Enter a valid email address.')
    }
  }

  async signOut() {
    await waitForDemoResponse()
  }
}

export interface MicrosoftAuthenticationProvider {
  connectDemoPlayer(username: string): Promise<MicrosoftProfileInput>
}

export class MockMicrosoftAuthenticationProvider implements MicrosoftAuthenticationProvider {
  async connectDemoPlayer(username: string): Promise<MicrosoftProfileInput> {
    await waitForDemoResponse()
    if (!validateMinecraftUsername(username)) {
      throw new IdentityServiceError('Minecraft usernames must be 3–16 characters and use only letters, numbers, or underscores.')
    }
    return {
      username,
      displayName: username,
      uuid: crypto.randomUUID(),
      avatarColor: demoAvatarColors[0],
      favoriteVersion: '1.21.1',
      preferredModloader: 'Vanilla',
      preferredGameSettings: {
        resolution: '1600 × 900',
        memoryGb: 4,
        fullscreen: false,
      },
    }
  }
}

export interface MinecraftProfileService {
  createOfflineProfile(ownerAccountId: string, input: OfflineProfileInput): PlayerProfile
  createMicrosoftProfile(ownerAccountId: string, input: MicrosoftProfileInput): PlayerProfile
  updateProfile(profile: PlayerProfile, changes: Partial<OfflineProfileInput>): PlayerProfile
}

function makeProfile(
  ownerAccountId: string,
  input: OfflineProfileInput,
  accountType: MinecraftAccountType,
  uuid: string | null,
): PlayerProfile {
  return {
    ...input,
    id: createId('player'),
    ownerAccountId,
    username: input.username.trim(),
    displayName: input.displayName.trim() || input.username.trim(),
    accountType,
    uuid,
    createdAt: new Date().toISOString(),
    lastPlayedAt: null,
    totalPlaytimeMinutes: 0,
  }
}

export class LocalMinecraftProfileService implements MinecraftProfileService {
  createOfflineProfile(ownerAccountId: string, input: OfflineProfileInput) {
    if (!validateMinecraftUsername(input.username)) {
      throw new IdentityServiceError('Minecraft usernames must be 3–16 characters and use only letters, numbers, or underscores.')
    }
    return makeProfile(ownerAccountId, input, 'offline', null)
  }

  createMicrosoftProfile(ownerAccountId: string, input: MicrosoftProfileInput) {
    if (!validateMinecraftUsername(input.username)) {
      throw new IdentityServiceError('Minecraft usernames must be 3–16 characters and use only letters, numbers, or underscores.')
    }
    return makeProfile(ownerAccountId, input, 'microsoft', input.uuid)
  }

  updateProfile(profile: PlayerProfile, changes: Partial<OfflineProfileInput>) {
    const username = changes.username?.trim() ?? profile.username
    if (profile.accountType === 'offline' && !validateMinecraftUsername(username)) {
      throw new IdentityServiceError('Minecraft usernames must be 3–16 characters and use only letters, numbers, or underscores.')
    }
    if (changes.avatarColor && !demoAvatarColors.some((color) => color === changes.avatarColor)) {
      throw new IdentityServiceError('Choose an appearance from the provided profile colors.')
    }
    return {
      ...profile,
      ...changes,
      username: profile.accountType === 'microsoft' ? profile.username : username,
      displayName: changes.displayName?.trim() || changes.username?.trim() || profile.displayName,
      preferredGameSettings: changes.preferredGameSettings ?? profile.preferredGameSettings,
    }
  }

}

export interface PlayerIdentityManager {
  setActivePlayer(accountId: string, profileId: string, profiles: PlayerProfile[]): string
}

export class LocalPlayerIdentityManager implements PlayerIdentityManager {
  setActivePlayer(accountId: string, profileId: string, profiles: PlayerProfile[]) {
    const profile = profiles.find(
      (item) => item.id === profileId && item.ownerAccountId === accountId,
    )
    if (!profile) {
      throw new IdentityServiceError('This player profile is not available for the current VLYO account.')
    }
    return profile.id
  }
}

export interface AccountSwitchingService {
  switchAccount(accountId: string, accounts: VlyoAccount[]): string
}

export class LocalAccountSwitchingService implements AccountSwitchingService {
  switchAccount(accountId: string, accounts: VlyoAccount[]) {
    if (!accounts.some((account) => account.id === accountId)) {
      throw new IdentityServiceError('This VLYO account is not available in the local demo.')
    }
    return accountId
  }
}

export function isModLoader(value: unknown): value is ModLoader {
  return value === 'Vanilla' || value === 'Fabric' || value === 'Forge' || value === 'NeoForge'
}
