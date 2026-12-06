import { createContext } from 'react'
import type { VlyoAccount } from '../../types/identity'
import type {
  ProfilePrivacySettings,
  SocialProfile,
  SocialProfileChanges,
  SocialRelationships,
  SocialReportRecord,
  SocialSnapshot,
} from '../../types/social'

export interface SocialContextValue {
  account: VlyoAccount | null
  myProfile: SocialProfile | null
  profiles: SocialProfile[]
  privacyByAccount: SocialSnapshot['privacyByAccount']
  relationshipsByAccount: SocialSnapshot['relationshipsByAccount']
  countAdjustmentsByAccount: SocialSnapshot['countAdjustmentsByAccount']
  persistenceError: boolean
  getPrivacy: (accountId: string) => ProfilePrivacySettings
  getRelationships: (accountId: string) => SocialRelationships
  getProfileByAccount: (accountId: string) => SocialProfile | null
  getProfileByUsername: (username: string) => SocialProfile | null
  isUsernameAvailable: (username: string) => boolean
  updateProfile: (changes: SocialProfileChanges) => boolean
  resetProfile: () => boolean
  updatePrivacy: (changes: Partial<ProfilePrivacySettings>) => boolean
  setPresence: (presence: SocialProfile['presence']) => void
  toggleFollow: (targetId: string) => void
  respondToFollowRequest: (requesterId: string, accept: boolean) => void
  sendFriendRequest: (targetId: string) => void
  respondToFriendRequest: (requesterId: string, accept: boolean) => void
  cancelFriendRequest: (targetId: string) => void
  removeFriend: (friendId: string) => void
  blockProfile: (targetId: string) => void
  unblockProfile: (targetId: string) => void
  reportProfile: (targetId: string, category: SocialReportRecord['category']) => void
}

export const SocialContext = createContext<SocialContextValue | null>(null)
