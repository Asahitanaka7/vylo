import type { ModLoader } from './domain'

export type VlyoLoginMethod = 'email' | 'google'
export type MinecraftAccountType = 'microsoft' | 'offline'

export interface VlyoAccount {
  id: string
  email: string
  displayName: string
  loginMethod: VlyoLoginMethod
  createdAt: string
}

export interface PreferredGameSettings {
  resolution: string
  memoryGb: number
  fullscreen: boolean
}

export interface PlayerProfile {
  id: string
  ownerAccountId: string
  username: string
  displayName: string
  accountType: MinecraftAccountType
  uuid: string | null
  avatarColor: string
  favoriteVersion: string
  preferredModloader: ModLoader
  preferredGameSettings: PreferredGameSettings
  createdAt: string
  lastPlayedAt: string | null
  totalPlaytimeMinutes: number
}

export interface IdentitySnapshot {
  version: 1
  accounts: VlyoAccount[]
  profiles: PlayerProfile[]
  authenticatedAccountId: string | null
  rememberSession: boolean
  activePlayerIds: Record<string, string | null>
}

export interface OfflineProfileInput {
  username: string
  displayName: string
  avatarColor: string
  favoriteVersion: string
  preferredModloader: ModLoader
  preferredGameSettings: PreferredGameSettings
}

export interface MicrosoftProfileInput extends OfflineProfileInput {
  uuid: string
}

export interface PlayerProfileChanges {
  username?: string
  displayName?: string
  avatarColor?: string
  favoriteVersion?: string
  preferredModloader?: ModLoader
  preferredGameSettings?: PreferredGameSettings
}

export interface ProviderIdentity {
  email: string
  displayName: string
  provider: 'google'
}
