import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react'
import { SocialContext } from './social-context'
import {
  defaultProfilePrivacy,
  emptySocialRelationships,
  LocalDemoSocialService,
  LocalSocialRepository,
} from './social-services'
import { useDemo } from '../use-demo'
import { useIdentity } from '../identity/use-identity'
import type {
  ProfilePrivacySettings,
  SocialProfile,
  SocialProfileChanges,
  SocialReportRecord,
  SocialSnapshot,
} from '../../types/social'

const socialService = new LocalDemoSocialService(new LocalSocialRepository())

export function SocialProvider({ children }: PropsWithChildren) {
  const { notify } = useDemo()
  const { account, playerProfiles } = useIdentity()
  const [snapshot, setSnapshot] = useState(() => socialService.loadSnapshot())
  const [persistenceError, setPersistenceError] = useState(false)
  const snapshotRef = useRef(snapshot)

  const commit = useCallback((update: (current: SocialSnapshot) => SocialSnapshot) => {
    const next = update(snapshotRef.current)
    if (next === snapshotRef.current) return true
    snapshotRef.current = next
    setSnapshot(next)
    try {
      socialService.saveSnapshot(next)
      setPersistenceError(false)
      return true
    } catch (error) {
      console.error('Unable to save VLYO social demo data in this browser.', error)
      setPersistenceError(true)
      notify('Social profile changes may not survive a refresh because browser storage is unavailable.', 'warning')
      return false
    }
  }, [notify])

  useEffect(() => {
    if (!account || snapshotRef.current.profiles.some((profile) => profile.accountId === account.id)) return
    commit((current) => socialService.ensureAccountProfile(current, account))
  }, [account, commit])

  const minecraftIdentities = useMemo(() => playerProfiles.map((profile) => ({
    id: profile.id,
    username: profile.username,
    accountType: profile.accountType,
    uuid: profile.uuid,
    avatarColor: profile.avatarColor,
    edition: 'Java Edition' as const,
    favoriteVersion: profile.favoriteVersion,
    preferredModloader: profile.preferredModloader,
    favoriteGameModes: [],
  })), [playerProfiles])

  useEffect(() => {
    if (!account) return
    commit((current) => socialService.syncMinecraftIdentities(
      current,
      account.id,
      minecraftIdentities,
    ))
  }, [account, commit, minecraftIdentities, snapshot.profiles])

  const getPrivacy = useCallback((accountId: string) => (
    snapshot.privacyByAccount[accountId] ?? defaultProfilePrivacy()
  ), [snapshot.privacyByAccount])

  const getRelationships = useCallback((accountId: string) => (
    snapshot.relationshipsByAccount[accountId] ?? emptySocialRelationships()
  ), [snapshot.relationshipsByAccount])

  const getProfileByAccount = useCallback((accountId: string) => (
    snapshot.profiles.find((profile) => profile.accountId === accountId) ?? null
  ), [snapshot.profiles])

  const getProfileByUsername = useCallback((username: string) => (
    snapshot.profiles.find((profile) => profile.username.toLowerCase() === username.toLowerCase()) ?? null
  ), [snapshot.profiles])

  const isUsernameAvailable = useCallback((username: string) => (
    account ? socialService.isUsernameAvailable(snapshot, username, account.id) : false
  ), [account, snapshot])

  const updateProfile = useCallback((changes: SocialProfileChanges) => {
    if (!account) return false
    const saved = commit((current) => socialService.updateProfile(current, account.id, changes))
    if (saved) notify('Your VLYO social profile was updated in this browser.', 'success')
    return saved
  }, [account, commit, notify])

  const resetProfile = useCallback(() => {
    if (!account) return false
    const saved = commit((current) => socialService.resetProfile(current, account))
    if (saved) notify('Your demo profile and privacy preferences were reset.', 'success')
    return saved
  }, [account, commit, notify])

  const updatePrivacy = useCallback((changes: Partial<ProfilePrivacySettings>) => {
    if (!account) return false
    const saved = commit((current) => socialService.updatePrivacy(current, account.id, changes))
    if (saved) notify('Privacy preferences saved locally.', 'success')
    return saved
  }, [account, commit, notify])

  const setPresence = useCallback((presence: SocialProfile['presence']) => {
    if (!account) return
    commit((current) => socialService.setPresence(current, account.id, presence))
  }, [account, commit])

  const toggleFollow = useCallback((targetId: string) => {
    if (!account) return
    let result: 'followed' | 'unfollowed' | 'requested' | 'request-cancelled' = 'followed'
    const saved = commit((current) => {
      const next = socialService.toggleFollow(current, account.id, targetId)
      result = next.result
      return next.snapshot
    })
    const messages = {
      followed: 'Player followed in this local demo.',
      unfollowed: 'Player unfollowed.',
      requested: 'Follow request sent in this local demo.',
      'request-cancelled': 'Follow request cancelled.',
    }
    if (saved) notify(messages[result], 'success')
  }, [account, commit, notify])

  const respondToFollowRequest = useCallback((requesterId: string, accept: boolean) => {
    if (!account) return
    if (commit((current) => socialService.respondToFollowRequest(current, account.id, requesterId, accept))) {
      notify(accept ? 'Follow request accepted.' : 'Follow request declined.')
    }
  }, [account, commit, notify])

  const sendFriendRequest = useCallback((targetId: string) => {
    if (!account) return
    if (commit((current) => socialService.sendFriendRequest(current, account.id, targetId))) {
      notify('Friend request sent in this local demo.')
    }
  }, [account, commit, notify])

  const respondToFriendRequest = useCallback((requesterId: string, accept: boolean) => {
    if (!account) return
    if (commit((current) => socialService.respondToFriendRequest(current, account.id, requesterId, accept))) {
      notify(accept ? 'Friend request accepted.' : 'Friend request declined.')
    }
  }, [account, commit, notify])

  const cancelFriendRequest = useCallback((targetId: string) => {
    if (!account) return
    if (commit((current) => socialService.cancelFriendRequest(current, account.id, targetId))) {
      notify('Friend request cancelled.')
    }
  }, [account, commit, notify])

  const removeFriend = useCallback((friendId: string) => {
    if (!account) return
    if (commit((current) => socialService.removeFriend(current, account.id, friendId))) {
      notify('Player removed from your demo friends list.')
    }
  }, [account, commit, notify])

  const blockProfile = useCallback((targetId: string) => {
    if (!account) return
    if (commit((current) => socialService.blockProfile(current, account.id, targetId))) {
      notify('Player blocked in this browser preview.')
    }
  }, [account, commit, notify])

  const unblockProfile = useCallback((targetId: string) => {
    if (!account) return
    if (commit((current) => socialService.unblockProfile(current, account.id, targetId))) {
      notify('Player unblocked.')
    }
  }, [account, commit, notify])

  const reportProfile = useCallback((
    targetId: string,
    category: SocialReportRecord['category'],
  ) => {
    if (!account) return
    if (commit((current) => socialService.reportProfile(current, account.id, targetId, category))) {
      notify('Demo report saved locally only. No moderation team was contacted.')
    }
  }, [account, commit, notify])

  const myProfile = snapshot.profiles.find((profile) => profile.accountId === account?.id) ?? null
  const value = useMemo(() => ({
    account,
    myProfile,
    profiles: snapshot.profiles,
    privacyByAccount: snapshot.privacyByAccount,
    relationshipsByAccount: snapshot.relationshipsByAccount,
    countAdjustmentsByAccount: snapshot.countAdjustmentsByAccount,
    persistenceError,
    getPrivacy,
    getRelationships,
    getProfileByAccount,
    getProfileByUsername,
    isUsernameAvailable,
    updateProfile,
    resetProfile,
    updatePrivacy,
    setPresence,
    toggleFollow,
    respondToFollowRequest,
    sendFriendRequest,
    respondToFriendRequest,
    cancelFriendRequest,
    removeFriend,
    blockProfile,
    unblockProfile,
    reportProfile,
  }), [
    account,
    myProfile,
    snapshot,
    persistenceError,
    getPrivacy,
    getRelationships,
    getProfileByAccount,
    getProfileByUsername,
    isUsernameAvailable,
    updateProfile,
    resetProfile,
    updatePrivacy,
    setPresence,
    toggleFollow,
    respondToFollowRequest,
    sendFriendRequest,
    respondToFriendRequest,
    cancelFriendRequest,
    removeFriend,
    blockProfile,
    unblockProfile,
    reportProfile,
  ])

  return <SocialContext.Provider value={value}>{children}</SocialContext.Provider>
}
