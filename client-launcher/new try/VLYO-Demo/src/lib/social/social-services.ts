import { createDemoSocialProfiles, createSocialProfileForAccount } from '../../data/social-profiles'
import type { VlyoAccount } from '../../types/identity'
import type {
  FriendRequestPolicy,
  MessagePolicy,
  ProfilePrivacySettings,
  PublicMinecraftIdentity,
  SocialCountAdjustments,
  SocialProfile,
  SocialProfileChanges,
  SocialRelationships,
  SocialReportRecord,
  SocialSnapshot,
} from '../../types/social'

const storageKey = 'vlyo.social.demo.v1'
const vlyoUsernamePattern = /^[A-Za-z0-9._]{3,20}$/
const imageDataPattern = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/

export class SocialServiceError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'SocialServiceError'
  }
}

export interface SocialRepository {
  load(): SocialSnapshot
  save(snapshot: SocialSnapshot): void
}

export interface SocialService {
  ensureAccountProfile(snapshot: SocialSnapshot, account: VlyoAccount): SocialSnapshot
  syncMinecraftIdentities(snapshot: SocialSnapshot, accountId: string, identities: PublicMinecraftIdentity[]): SocialSnapshot
  isUsernameAvailable(snapshot: SocialSnapshot, username: string, accountId: string): boolean
  updateProfile(snapshot: SocialSnapshot, accountId: string, changes: SocialProfileChanges): SocialSnapshot
  resetProfile(snapshot: SocialSnapshot, account: VlyoAccount): SocialSnapshot
  updatePrivacy(snapshot: SocialSnapshot, accountId: string, changes: Partial<ProfilePrivacySettings>): SocialSnapshot
  setPresence(snapshot: SocialSnapshot, accountId: string, presence: SocialProfile['presence']): SocialSnapshot
  toggleFollow(snapshot: SocialSnapshot, viewerId: string, targetId: string): {
    snapshot: SocialSnapshot
    result: 'followed' | 'unfollowed' | 'requested' | 'request-cancelled'
  }
  respondToFollowRequest(snapshot: SocialSnapshot, ownerId: string, requesterId: string, accept: boolean): SocialSnapshot
  sendFriendRequest(snapshot: SocialSnapshot, senderId: string, targetId: string): SocialSnapshot
  respondToFriendRequest(snapshot: SocialSnapshot, ownerId: string, requesterId: string, accept: boolean): SocialSnapshot
  cancelFriendRequest(snapshot: SocialSnapshot, senderId: string, targetId: string): SocialSnapshot
  removeFriend(snapshot: SocialSnapshot, accountId: string, friendId: string): SocialSnapshot
  blockProfile(snapshot: SocialSnapshot, viewerId: string, targetId: string): SocialSnapshot
  unblockProfile(snapshot: SocialSnapshot, viewerId: string, targetId: string): SocialSnapshot
  reportProfile(snapshot: SocialSnapshot, reporterId: string, targetId: string, category: SocialReportRecord['category']): SocialSnapshot
}

export function defaultProfilePrivacy(): ProfilePrivacySettings {
  return {
    visibility: 'public',
    showOnlineStatus: true,
    showMinecraftUsernames: true,
    showLinkedAccounts: true,
    showInventory: true,
    showAchievements: true,
    showActivity: true,
    showVideos: true,
    showServers: true,
    showFriendsList: true,
    friendRequestsFrom: 'everyone',
    messagesFrom: 'friends',
  }
}

export function emptySocialRelationships(): SocialRelationships {
  return {
    followingIds: [],
    friendIds: [],
    incomingFriendRequestIds: [],
    outgoingFriendRequestIds: [],
    incomingFollowRequestIds: [],
    outgoingFollowRequestIds: [],
    blockedAccountIds: [],
  }
}

function emptyCountAdjustments(): SocialCountAdjustments {
  return { followers: 0, following: 0, friends: 0 }
}

function createInitialSnapshot(): SocialSnapshot {
  const profiles = createDemoSocialProfiles()
  const privacyByAccount = Object.fromEntries(
    profiles.map((profile) => [profile.accountId, defaultProfilePrivacy()]),
  )
  const relationshipsByAccount: Record<string, SocialRelationships> = {
    'vlyo-demo-alex': {
      ...emptySocialRelationships(),
      followingIds: ['demo-pvp-zenith', 'demo-creator-ember'],
      friendIds: ['demo-pvp-zenith'],
      incomingFriendRequestIds: ['demo-casual-moss'],
    },
    'demo-pvp-zenith': {
      ...emptySocialRelationships(),
      followingIds: ['vlyo-demo-alex', 'demo-esports-nova'],
      friendIds: ['vlyo-demo-alex'],
    },
    'demo-casual-moss': {
      ...emptySocialRelationships(),
      followingIds: ['vlyo-demo-alex', 'demo-creator-ember'],
      outgoingFriendRequestIds: ['vlyo-demo-alex'],
    },
    'demo-creator-ember': {
      ...emptySocialRelationships(),
      followingIds: ['vlyo-demo-alex', 'demo-casual-moss'],
    },
    'demo-esports-nova': {
      ...emptySocialRelationships(),
      followingIds: ['demo-pvp-zenith', 'demo-creator-ember'],
    },
  }
  return {
    version: 1,
    profiles,
    privacyByAccount,
    relationshipsByAccount,
    countAdjustmentsByAccount: Object.fromEntries(
      profiles.map((profile) => [profile.accountId, emptyCountAdjustments()]),
    ),
    reports: [],
  }
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

function isSocialProfile(value: unknown): value is SocialProfile {
  if (!value || typeof value !== 'object') return false
  const profile = value as SocialProfile
  return typeof profile.accountId === 'string'
    && typeof profile.username === 'string'
    && vlyoUsernamePattern.test(profile.username)
    && typeof profile.displayName === 'string'
    && typeof profile.avatarColor === 'string'
    && (profile.avatarDataUrl === null || typeof profile.avatarDataUrl === 'string')
    && typeof profile.biography === 'string'
    && (profile.location === null || typeof profile.location === 'string')
    && typeof profile.createdAt === 'string'
    && ['Lite', 'Studio', 'Private', 'Private+'].includes(profile.membership)
    && ['online', 'away', 'offline'].includes(profile.presence)
    && ['unverified', 'demo-only'].includes(profile.verificationStatus)
    && Boolean(profile.stats)
    && typeof profile.stats.followers === 'number'
    && Array.isArray(profile.minecraftIdentities)
    && isStringArray(profile.favoriteGames)
    && isStringArray(profile.favoriteGameModes)
    && isStringArray(profile.interests)
    && Array.isArray(profile.achievements)
    && Array.isArray(profile.cosmetics)
    && Array.isArray(profile.activity)
    && Array.isArray(profile.videos)
    && Array.isArray(profile.servers)
    && Array.isArray(profile.featuredAchievementIds)
    && Array.isArray(profile.featuredCosmeticIds)
    && Array.isArray(profile.featuredVideoIds)
}

function isPrivacySettings(value: unknown): value is ProfilePrivacySettings {
  if (!value || typeof value !== 'object') return false
  const privacy = value as ProfilePrivacySettings
  return (privacy.visibility === 'public' || privacy.visibility === 'private')
    && typeof privacy.showOnlineStatus === 'boolean'
    && typeof privacy.showMinecraftUsernames === 'boolean'
    && typeof privacy.showLinkedAccounts === 'boolean'
    && typeof privacy.showInventory === 'boolean'
    && typeof privacy.showAchievements === 'boolean'
    && typeof privacy.showActivity === 'boolean'
    && typeof privacy.showVideos === 'boolean'
    && typeof privacy.showServers === 'boolean'
    && typeof privacy.showFriendsList === 'boolean'
    && ['everyone', 'followers', 'no-one'].includes(privacy.friendRequestsFrom)
    && ['everyone', 'friends', 'no-one'].includes(privacy.messagesFrom)
}

function isRelationships(value: unknown): value is SocialRelationships {
  if (!value || typeof value !== 'object') return false
  const relations = value as SocialRelationships
  return isStringArray(relations.followingIds)
    && isStringArray(relations.friendIds)
    && isStringArray(relations.incomingFriendRequestIds)
    && isStringArray(relations.outgoingFriendRequestIds)
    && isStringArray(relations.incomingFollowRequestIds)
    && isStringArray(relations.outgoingFollowRequestIds)
    && isStringArray(relations.blockedAccountIds)
}

function isCountAdjustments(value: unknown): value is SocialCountAdjustments {
  if (!value || typeof value !== 'object') return false
  const counts = value as SocialCountAdjustments
  return Number.isFinite(counts.followers)
    && Number.isFinite(counts.following)
    && Number.isFinite(counts.friends)
}

function isSnapshot(value: unknown): value is SocialSnapshot {
  if (!value || typeof value !== 'object') return false
  const snapshot = value as SocialSnapshot
  if (snapshot.version !== 1 || !Array.isArray(snapshot.profiles)
    || !snapshot.profiles.every(isSocialProfile) || !snapshot.privacyByAccount
    || !snapshot.relationshipsByAccount || !snapshot.countAdjustmentsByAccount
    || !Array.isArray(snapshot.reports)) return false
  return Object.values(snapshot.privacyByAccount).every(isPrivacySettings)
    && Object.values(snapshot.relationshipsByAccount).every(isRelationships)
    && Object.values(snapshot.countAdjustmentsByAccount).every(isCountAdjustments)
    && snapshot.reports.every((report) => Boolean(report)
      && typeof report.reporterAccountId === 'string'
      && typeof report.targetAccountId === 'string'
      && ['spam', 'impersonation', 'harassment', 'inappropriate', 'other'].includes(report.category)
      && typeof report.createdAt === 'string')
}

export class LocalSocialRepository implements SocialRepository {
  load() {
    try {
      const raw = localStorage.getItem(storageKey)
      if (!raw) return createInitialSnapshot()
      const stored: unknown = JSON.parse(raw)
      if (!isSnapshot(stored)) throw new Error('Stored social data did not match the current demo format.')
      return stored
    } catch (error) {
      console.error('Unable to load VLYO social demo data. Starting with sample profiles.', error)
      return createInitialSnapshot()
    }
  }

  save(snapshot: SocialSnapshot) {
    localStorage.setItem(storageKey, JSON.stringify(snapshot))
  }
}

function getRelationships(snapshot: SocialSnapshot, accountId: string) {
  return snapshot.relationshipsByAccount[accountId] ?? emptySocialRelationships()
}

function setRelationships(
  snapshot: SocialSnapshot,
  updates: Record<string, Partial<SocialRelationships>>,
): SocialSnapshot {
  const relationshipsByAccount = { ...snapshot.relationshipsByAccount }
  for (const [accountId, changes] of Object.entries(updates)) {
    const current = relationshipsByAccount[accountId] ?? emptySocialRelationships()
    relationshipsByAccount[accountId] = { ...current, ...changes }
  }
  return { ...snapshot, relationshipsByAccount }
}

function adjustCount(
  snapshot: SocialSnapshot,
  accountId: string,
  key: keyof SocialCountAdjustments,
  amount: number,
): SocialSnapshot {
  const current = snapshot.countAdjustmentsByAccount[accountId] ?? emptyCountAdjustments()
  return {
    ...snapshot,
    countAdjustmentsByAccount: {
      ...snapshot.countAdjustmentsByAccount,
      [accountId]: { ...current, [key]: current[key] + amount },
    },
  }
}

function changeRelationship(
  items: string[],
  accountId: string,
  enabled: boolean,
) {
  return enabled
    ? items.includes(accountId) ? items : [...items, accountId]
    : items.filter((item) => item !== accountId)
}

function updatePair(
  snapshot: SocialSnapshot,
  firstId: string,
  firstList: keyof SocialRelationships,
  secondId: string,
  secondList: keyof SocialRelationships,
  enabled: boolean,
) {
  const first = getRelationships(snapshot, firstId)
  const second = getRelationships(snapshot, secondId)
  return setRelationships(snapshot, {
    [firstId]: { [firstList]: changeRelationship(first[firstList], secondId, enabled) },
    [secondId]: { [secondList]: changeRelationship(second[secondList], firstId, enabled) },
  })
}

function defaultRequestPolicy(policy: FriendRequestPolicy) {
  return ['everyone', 'followers', 'no-one'].includes(policy)
}

function defaultMessagePolicy(policy: MessagePolicy) {
  return ['everyone', 'friends', 'no-one'].includes(policy)
}

function sanitizeList(list: string[]) {
  return [...new Set(list.map((item) => item.trim()).filter(Boolean))].slice(0, 8)
}

export class LocalDemoSocialService implements SocialService {
  private readonly repository: SocialRepository

  constructor(repository: SocialRepository) {
    this.repository = repository
  }

  loadSnapshot() {
    return this.repository.load()
  }

  saveSnapshot(snapshot: SocialSnapshot) {
    this.repository.save(snapshot)
  }

  ensureAccountProfile(snapshot: SocialSnapshot, account: VlyoAccount) {
    if (snapshot.profiles.some((profile) => profile.accountId === account.id)) return snapshot
    const profile = createSocialProfileForAccount(account, snapshot.profiles)
    return {
      ...snapshot,
      profiles: [...snapshot.profiles, profile],
      privacyByAccount: {
        ...snapshot.privacyByAccount,
        [account.id]: defaultProfilePrivacy(),
      },
      relationshipsByAccount: {
        ...snapshot.relationshipsByAccount,
        [account.id]: emptySocialRelationships(),
      },
      countAdjustmentsByAccount: {
        ...snapshot.countAdjustmentsByAccount,
        [account.id]: emptyCountAdjustments(),
      },
    }
  }

  syncMinecraftIdentities(snapshot: SocialSnapshot, accountId: string, identities: PublicMinecraftIdentity[]) {
    const profile = snapshot.profiles.find((item) => item.accountId === accountId)
    if (!profile || JSON.stringify(profile.minecraftIdentities) === JSON.stringify(identities)) return snapshot
    const featuredId = profile.featuredMinecraftIdentityId
      && identities.some((identity) => identity.id === profile.featuredMinecraftIdentityId)
      ? profile.featuredMinecraftIdentityId
      : identities[0]?.id ?? null
    return {
      ...snapshot,
      profiles: snapshot.profiles.map((item) => item.accountId === accountId
        ? { ...item, minecraftIdentities: identities, featuredMinecraftIdentityId: featuredId }
        : item),
    }
  }

  isUsernameAvailable(snapshot: SocialSnapshot, username: string, accountId: string) {
    const normalized = username.trim().toLowerCase()
    return vlyoUsernamePattern.test(username.trim())
      && !snapshot.profiles.some((profile) => (
        profile.accountId !== accountId && profile.username.toLowerCase() === normalized
      ))
  }

  updateProfile(snapshot: SocialSnapshot, accountId: string, changes: SocialProfileChanges) {
    const profile = snapshot.profiles.find((item) => item.accountId === accountId)
    if (!profile) throw new SocialServiceError('Your VLYO social profile is not available.')
    if (!this.isUsernameAvailable(snapshot, changes.username, accountId)) {
      throw new SocialServiceError('Choose an available VLYO username using 3–20 letters, numbers, periods, or underscores.')
    }
    const displayName = changes.displayName.trim()
    if (displayName.length < 2 || displayName.length > 40) {
      throw new SocialServiceError('Display names must be between 2 and 40 characters.')
    }
    if (changes.biography.length > 240) {
      throw new SocialServiceError('Your biography must be 240 characters or fewer.')
    }
    if (changes.location.trim().length > 64) {
      throw new SocialServiceError('Location must be 64 characters or fewer.')
    }
    if (!/^#[\da-f]{6}$/i.test(changes.avatarColor)) {
      throw new SocialServiceError('Choose a valid profile color.')
    }
    for (const image of [changes.avatarDataUrl, changes.coverDataUrl]) {
      if (image !== null && (image.length > 350_000 || !imageDataPattern.test(image))) {
        throw new SocialServiceError('Choose a JPEG, PNG, or WebP preview image smaller than 192 KB.')
      }
    }
    if (changes.favoriteGames.length > 8 || changes.favoriteGameModes.length > 8) {
      throw new SocialServiceError('Choose up to eight favorite games and game modes.')
    }
    const profileChanges: Partial<SocialProfile> = {
      username: changes.username.trim(),
      displayName,
      biography: changes.biography.trim(),
      location: changes.location.trim() || null,
      avatarColor: changes.avatarColor,
      avatarDataUrl: changes.avatarDataUrl,
      coverTheme: changes.coverTheme,
      coverDataUrl: changes.coverDataUrl,
      favoriteGames: sanitizeList(changes.favoriteGames),
      favoriteGameModes: sanitizeList(changes.favoriteGameModes),
      featuredMinecraftIdentityId: changes.featuredMinecraftIdentityId,
      featuredAchievementIds: changes.featuredAchievementIds.filter((id) => profile.achievements.some((item) => item.id === id)).slice(0, 3),
      featuredCosmeticIds: changes.featuredCosmeticIds.filter((id) => profile.cosmetics.some((item) => item.id === id && item.owned)).slice(0, 3),
      featuredVideoIds: changes.featuredVideoIds.filter((id) => profile.videos.some((item) => item.id === id)).slice(0, 3),
      layout: changes.layout,
    }
    if (changes.featuredMinecraftIdentityId
      && !profile.minecraftIdentities.some((identity) => identity.id === changes.featuredMinecraftIdentityId)) {
      throw new SocialServiceError('Choose one of your linked Minecraft profiles as the featured identity.')
    }
    return {
      ...snapshot,
      profiles: snapshot.profiles.map((item) => (
        item.accountId === accountId ? { ...item, ...profileChanges } : item
      )),
    }
  }

  resetProfile(snapshot: SocialSnapshot, account: VlyoAccount) {
    const defaults = createDemoSocialProfiles().find((profile) => profile.accountId === account.id)
      ?? createSocialProfileForAccount(account, snapshot.profiles.filter((profile) => profile.accountId !== account.id))
    return {
      ...snapshot,
      profiles: snapshot.profiles.map((profile) => profile.accountId === account.id ? defaults : profile),
      privacyByAccount: {
        ...snapshot.privacyByAccount,
        [account.id]: defaultProfilePrivacy(),
      },
    }
  }

  updatePrivacy(snapshot: SocialSnapshot, accountId: string, changes: Partial<ProfilePrivacySettings>) {
    const current = snapshot.privacyByAccount[accountId] ?? defaultProfilePrivacy()
    const next = { ...current, ...changes }
    if (!defaultRequestPolicy(next.friendRequestsFrom) || !defaultMessagePolicy(next.messagesFrom)) {
      throw new SocialServiceError('Choose a supported social contact preference.')
    }
    return {
      ...snapshot,
      privacyByAccount: { ...snapshot.privacyByAccount, [accountId]: next },
    }
  }

  setPresence(snapshot: SocialSnapshot, accountId: string, presence: SocialProfile['presence']) {
    return {
      ...snapshot,
      profiles: snapshot.profiles.map((profile) => (
        profile.accountId === accountId ? { ...profile, presence } : profile
      )),
    }
  }

  toggleFollow(snapshot: SocialSnapshot, viewerId: string, targetId: string) {
    if (viewerId === targetId) throw new SocialServiceError('You cannot follow your own profile.')
    const target = snapshot.profiles.find((profile) => profile.accountId === targetId)
    if (!target) throw new SocialServiceError('This player profile is not available.')
    const viewerRelations = getRelationships(snapshot, viewerId)
    const targetRelations = getRelationships(snapshot, targetId)
    if (viewerRelations.blockedAccountIds.includes(targetId) || targetRelations.blockedAccountIds.includes(viewerId)) {
      throw new SocialServiceError('This social connection is unavailable.')
    }
    if (viewerRelations.followingIds.includes(targetId)) {
      let next = setRelationships(snapshot, {
        [viewerId]: { followingIds: changeRelationship(viewerRelations.followingIds, targetId, false) },
      })
      next = adjustCount(next, viewerId, 'following', -1)
      next = adjustCount(next, targetId, 'followers', -1)
      return { snapshot: next, result: 'unfollowed' as const }
    }
    if (viewerRelations.outgoingFollowRequestIds.includes(targetId)) {
      return {
        snapshot: setRelationships(snapshot, {
          [viewerId]: { outgoingFollowRequestIds: changeRelationship(viewerRelations.outgoingFollowRequestIds, targetId, false) },
          [targetId]: { incomingFollowRequestIds: changeRelationship(targetRelations.incomingFollowRequestIds, viewerId, false) },
        }),
        result: 'request-cancelled' as const,
      }
    }
    if (snapshot.privacyByAccount[targetId]?.visibility === 'private') {
      return {
        snapshot: setRelationships(snapshot, {
          [viewerId]: { outgoingFollowRequestIds: changeRelationship(viewerRelations.outgoingFollowRequestIds, targetId, true) },
          [targetId]: { incomingFollowRequestIds: changeRelationship(targetRelations.incomingFollowRequestIds, viewerId, true) },
        }),
        result: 'requested' as const,
      }
    }
    let next = setRelationships(snapshot, {
      [viewerId]: { followingIds: changeRelationship(viewerRelations.followingIds, targetId, true) },
    })
    next = adjustCount(next, viewerId, 'following', 1)
    next = adjustCount(next, targetId, 'followers', 1)
    return { snapshot: next, result: 'followed' as const }
  }

  respondToFollowRequest(snapshot: SocialSnapshot, ownerId: string, requesterId: string, accept: boolean) {
    const owner = getRelationships(snapshot, ownerId)
    const requester = getRelationships(snapshot, requesterId)
    if (!owner.incomingFollowRequestIds.includes(requesterId)) {
      throw new SocialServiceError('That follow request is no longer available.')
    }
    let next = setRelationships(snapshot, {
      [ownerId]: { incomingFollowRequestIds: changeRelationship(owner.incomingFollowRequestIds, requesterId, false) },
      [requesterId]: { outgoingFollowRequestIds: changeRelationship(requester.outgoingFollowRequestIds, ownerId, false) },
    })
    if (accept) {
      next = setRelationships(next, {
        [requesterId]: {
          followingIds: changeRelationship(getRelationships(next, requesterId).followingIds, ownerId, true),
        },
      })
      next = adjustCount(next, requesterId, 'following', 1)
      next = adjustCount(next, ownerId, 'followers', 1)
    }
    return next
  }

  sendFriendRequest(snapshot: SocialSnapshot, senderId: string, targetId: string) {
    if (senderId === targetId) throw new SocialServiceError('You cannot send a friend request to yourself.')
    const target = snapshot.profiles.find((profile) => profile.accountId === targetId)
    if (!target) throw new SocialServiceError('This player profile is not available.')
    const senderRelations = getRelationships(snapshot, senderId)
    const targetRelations = getRelationships(snapshot, targetId)
    if (senderRelations.blockedAccountIds.includes(targetId) || targetRelations.blockedAccountIds.includes(senderId)) {
      throw new SocialServiceError('This social connection is unavailable.')
    }
    if (targetRelations.friendIds.includes(senderId)) throw new SocialServiceError('You are already friends.')
    if (targetRelations.incomingFriendRequestIds.includes(senderId)) {
      return this.respondToFriendRequest(snapshot, targetId, senderId, true)
    }
    const privacy = snapshot.privacyByAccount[targetId] ?? defaultProfilePrivacy()
    if (privacy.friendRequestsFrom === 'no-one'
      || (privacy.friendRequestsFrom === 'followers' && !senderRelations.followingIds.includes(targetId))) {
      throw new SocialServiceError('This player is not accepting friend requests from your account.')
    }
    return setRelationships(snapshot, {
      [senderId]: { outgoingFriendRequestIds: changeRelationship(senderRelations.outgoingFriendRequestIds, targetId, true) },
      [targetId]: { incomingFriendRequestIds: changeRelationship(targetRelations.incomingFriendRequestIds, senderId, true) },
    })
  }

  respondToFriendRequest(snapshot: SocialSnapshot, ownerId: string, requesterId: string, accept: boolean) {
    const owner = getRelationships(snapshot, ownerId)
    const requester = getRelationships(snapshot, requesterId)
    if (!owner.incomingFriendRequestIds.includes(requesterId)) {
      throw new SocialServiceError('That friend request is no longer available.')
    }
    let next = setRelationships(snapshot, {
      [ownerId]: {
        incomingFriendRequestIds: changeRelationship(owner.incomingFriendRequestIds, requesterId, false),
        friendIds: changeRelationship(owner.friendIds, requesterId, accept),
      },
      [requesterId]: {
        outgoingFriendRequestIds: changeRelationship(requester.outgoingFriendRequestIds, ownerId, false),
        friendIds: changeRelationship(requester.friendIds, ownerId, accept),
      },
    })
    if (accept) {
      next = adjustCount(next, ownerId, 'friends', 1)
      next = adjustCount(next, requesterId, 'friends', 1)
    }
    return next
  }

  cancelFriendRequest(snapshot: SocialSnapshot, senderId: string, targetId: string) {
    const sender = getRelationships(snapshot, senderId)
    const target = getRelationships(snapshot, targetId)
    return setRelationships(snapshot, {
      [senderId]: { outgoingFriendRequestIds: changeRelationship(sender.outgoingFriendRequestIds, targetId, false) },
      [targetId]: { incomingFriendRequestIds: changeRelationship(target.incomingFriendRequestIds, senderId, false) },
    })
  }

  removeFriend(snapshot: SocialSnapshot, accountId: string, friendId: string) {
    const current = getRelationships(snapshot, accountId)
    if (!current.friendIds.includes(friendId)) return snapshot
    let next = updatePair(snapshot, accountId, 'friendIds', friendId, 'friendIds', false)
    next = adjustCount(next, accountId, 'friends', -1)
    next = adjustCount(next, friendId, 'friends', -1)
    return next
  }

  blockProfile(snapshot: SocialSnapshot, viewerId: string, targetId: string) {
    if (viewerId === targetId) throw new SocialServiceError('You cannot block your own profile.')
    if (!snapshot.profiles.some((profile) => profile.accountId === targetId)) {
      throw new SocialServiceError('This player profile is not available.')
    }
    const viewer = getRelationships(snapshot, viewerId)
    if (viewer.blockedAccountIds.includes(targetId)) return snapshot
    let next = setRelationships(snapshot, {
      [viewerId]: {
        blockedAccountIds: changeRelationship(viewer.blockedAccountIds, targetId, true),
        outgoingFriendRequestIds: changeRelationship(viewer.outgoingFriendRequestIds, targetId, false),
        outgoingFollowRequestIds: changeRelationship(viewer.outgoingFollowRequestIds, targetId, false),
      },
    })
    const target = getRelationships(next, targetId)
    next = setRelationships(next, {
      [targetId]: {
        incomingFriendRequestIds: changeRelationship(target.incomingFriendRequestIds, viewerId, false),
        incomingFollowRequestIds: changeRelationship(target.incomingFollowRequestIds, viewerId, false),
      },
    })
    if (viewer.followingIds.includes(targetId)) {
      next = setRelationships(next, {
        [viewerId]: { followingIds: changeRelationship(getRelationships(next, viewerId).followingIds, targetId, false) },
      })
      next = adjustCount(next, viewerId, 'following', -1)
      next = adjustCount(next, targetId, 'followers', -1)
    }
    if (target.followingIds.includes(viewerId)) {
      next = setRelationships(next, {
        [targetId]: { followingIds: changeRelationship(getRelationships(next, targetId).followingIds, viewerId, false) },
      })
      next = adjustCount(next, targetId, 'following', -1)
      next = adjustCount(next, viewerId, 'followers', -1)
    }
    const currentViewer = getRelationships(next, viewerId)
    if (currentViewer.friendIds.includes(targetId)) next = this.removeFriend(next, viewerId, targetId)
    return next
  }

  unblockProfile(snapshot: SocialSnapshot, viewerId: string, targetId: string) {
    const viewer = getRelationships(snapshot, viewerId)
    return setRelationships(snapshot, {
      [viewerId]: { blockedAccountIds: changeRelationship(viewer.blockedAccountIds, targetId, false) },
    })
  }

  reportProfile(snapshot: SocialSnapshot, reporterId: string, targetId: string, category: SocialReportRecord['category']) {
    if (reporterId === targetId) throw new SocialServiceError('You cannot report your own profile.')
    if (!snapshot.profiles.some((profile) => profile.accountId === targetId)) {
      throw new SocialServiceError('This player profile is not available.')
    }
    if (snapshot.reports.some((report) => report.reporterAccountId === reporterId && report.targetAccountId === targetId)) {
      throw new SocialServiceError('You have already recorded a demo report for this profile.')
    }
    return {
      ...snapshot,
      reports: [...snapshot.reports, {
        reporterAccountId: reporterId,
        targetAccountId: targetId,
        category,
        createdAt: new Date().toISOString(),
      }],
    }
  }
}
