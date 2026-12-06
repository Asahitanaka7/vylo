import { createContext } from 'react'
import type {
  IdentitySnapshot,
  OfflineProfileInput,
  PlayerProfile,
  PlayerProfileChanges,
  VlyoAccount,
} from '../../types/identity'

export interface IdentityContextValue {
  accounts: VlyoAccount[]
  account: VlyoAccount | null
  playerProfiles: PlayerProfile[]
  activePlayer: PlayerProfile | null
  isAuthenticated: boolean
  persistenceError: boolean
  signInWithEmail: (email: string, password: string, rememberMe: boolean) => Promise<void>
  registerWithEmail: (email: string, displayName: string, password: string, rememberMe: boolean) => Promise<void>
  signInWithGoogle: () => Promise<boolean>
  requestPasswordReset: (email: string) => Promise<void>
  signOut: () => Promise<void>
  switchAccount: (accountId: string) => void
  updateAccountDisplayName: (displayName: string) => void
  createOfflineProfile: (input: OfflineProfileInput) => PlayerProfile
  connectMicrosoftAccount: (username: string) => Promise<PlayerProfile>
  updatePlayerProfile: (profileId: string, changes: PlayerProfileChanges) => void
  deletePlayerProfile: (profileId: string) => void
  selectPlayer: (profileId: string) => void
}

export const IdentityContext = createContext<IdentityContextValue | null>(null)

export type { IdentitySnapshot }
