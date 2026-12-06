import type { ModLoader } from './domain'

export type MembershipTier = 'Lite' | 'Studio' | 'Private' | 'Private+'
export type SocialPresence = 'online' | 'away' | 'offline'
export type ProfileVisibility = 'public' | 'private'
export type ProfileLayout = 'balanced' | 'showcase' | 'compact'
export type FriendRequestPolicy = 'everyone' | 'followers' | 'no-one'
export type MessagePolicy = 'everyone' | 'friends' | 'no-one'
export type SocialRelationList = 'followers' | 'following' | 'friends'

export interface SocialCounts {
  followers: number
  following: number
  friends: number
}

export interface SocialProfileStats extends SocialCounts {
  publishedVideos: number
  totalLikes: number
  totalPlaytimeMinutes: number
  sessionsPlayed: number
  favoriteVersion: string
  favoriteGameMode: string
  mostPlayedServer: string
  pvpWins: number
  pvpLosses: number
  competitiveMatches: number
  tournamentHistory: string[]
}

export interface PublicMinecraftIdentity {
  id: string
  username: string
  accountType: 'microsoft' | 'offline'
  uuid: string | null
  avatarColor: string
  edition: 'Java Edition'
  favoriteVersion: string
  preferredModloader: ModLoader
  favoriteGameModes: string[]
}

export type AchievementCategory =
  | 'VLYO milestone'
  | 'Community'
  | 'Minecraft'
  | 'Creator'
  | 'Esports'
  | 'Seasonal'

export type AchievementRarity = 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary'

export interface SocialAchievement {
  id: string
  name: string
  description: string
  category: AchievementCategory
  rarity: AchievementRarity
  unlockedAt: string
  icon: 'spark' | 'compass' | 'pickaxe' | 'camera' | 'trophy' | 'season'
  verified: boolean
}

export type CosmeticCategory =
  | 'Pets'
  | 'Wings'
  | 'Bodywear'
  | 'Companions'
  | 'Suits'
  | 'Effects'
  | 'Bundles'

export interface SocialCosmetic {
  id: string
  name: string
  category: CosmeticCategory
  description: string
  color: string
  rarity: 'Standard' | 'Uncommon' | 'Rare' | 'Epic' | 'Seasonal'
  owned: boolean
  equipped: boolean
  public: boolean
}

export interface SocialActivity {
  id: string
  title: string
  detail: string
  date: string
  kind: 'gaming' | 'achievement' | 'social' | 'creator' | 'esports'
  public: boolean
}

export interface SocialVideo {
  id: string
  title: string
  description: string
  publishedAt: string
  views: number
  likes: number
  artwork: 'forest' | 'arena' | 'sunset' | 'stone'
  pinned: boolean
  public: boolean
}

export interface SocialServer {
  id: string
  name: string
  description: string
  gameMode: string
  versions: string[]
  website: string | null
  community: string | null
  verified: boolean
  public: boolean
}

export interface CreatorProfileData {
  featuredPlaylists: string[]
  monetizationStatus: 'not-assessed' | 'not-eligible' | 'eligibility-review'
  businessContactAvailable: boolean
}

export interface SocialProfile {
  accountId: string
  username: string
  displayName: string
  avatarColor: string
  avatarDataUrl: string | null
  coverTheme: 'ridge' | 'aurora' | 'forest' | 'arena' | 'creator'
  coverDataUrl: string | null
  biography: string
  location: string | null
  createdAt: string
  membership: MembershipTier
  presence: SocialPresence
  verificationStatus: 'unverified' | 'demo-only'
  stats: SocialProfileStats
  minecraftIdentities: PublicMinecraftIdentity[]
  favoriteGames: string[]
  favoriteGameModes: string[]
  interests: string[]
  achievements: SocialAchievement[]
  cosmetics: SocialCosmetic[]
  equippedLoadoutName: string
  activity: SocialActivity[]
  videos: SocialVideo[]
  servers: SocialServer[]
  creator: CreatorProfileData
  featuredMinecraftIdentityId: string | null
  featuredAchievementIds: string[]
  featuredCosmeticIds: string[]
  featuredVideoIds: string[]
  layout: ProfileLayout
}

export interface ProfilePrivacySettings {
  visibility: ProfileVisibility
  showOnlineStatus: boolean
  showMinecraftUsernames: boolean
  showLinkedAccounts: boolean
  showInventory: boolean
  showAchievements: boolean
  showActivity: boolean
  showVideos: boolean
  showServers: boolean
  showFriendsList: boolean
  friendRequestsFrom: FriendRequestPolicy
  messagesFrom: MessagePolicy
}

export interface SocialRelationships {
  followingIds: string[]
  friendIds: string[]
  incomingFriendRequestIds: string[]
  outgoingFriendRequestIds: string[]
  incomingFollowRequestIds: string[]
  outgoingFollowRequestIds: string[]
  blockedAccountIds: string[]
}

export interface SocialCountAdjustments {
  followers: number
  following: number
  friends: number
}

export interface SocialReportRecord {
  reporterAccountId: string
  targetAccountId: string
  category: 'spam' | 'impersonation' | 'harassment' | 'inappropriate' | 'other'
  createdAt: string
}

export interface SocialSnapshot {
  version: 1
  profiles: SocialProfile[]
  privacyByAccount: Record<string, ProfilePrivacySettings>
  relationshipsByAccount: Record<string, SocialRelationships>
  countAdjustmentsByAccount: Record<string, SocialCountAdjustments>
  reports: SocialReportRecord[]
}

export interface SocialProfileChanges {
  username: string
  displayName: string
  biography: string
  location: string
  avatarColor: string
  avatarDataUrl: string | null
  coverTheme: SocialProfile['coverTheme']
  coverDataUrl: string | null
  favoriteGames: string[]
  favoriteGameModes: string[]
  featuredMinecraftIdentityId: string | null
  featuredAchievementIds: string[]
  featuredCosmeticIds: string[]
  featuredVideoIds: string[]
  layout: ProfileLayout
}
