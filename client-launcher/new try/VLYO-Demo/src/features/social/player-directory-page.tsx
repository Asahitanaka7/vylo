import { useMemo, useState } from 'react'
import {
  ArrowUpRight,
  Check,
  Compass,
  Search,
  UserRoundPlus,
  UsersRound,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../../components/ui/button'
import { useSocial } from '../../lib/social/use-social'
import type { SocialProfile } from '../../types/social'
import { formatSocialCount } from './social-utils'
import { SocialAvatar, SocialPresence } from './social-ui'

type DirectoryFilter = 'all' | 'creators' | 'competitive' | 'following' | 'online'
const noBlockedIds: string[] = []

function IncomingRequests() {
  const {
    account,
    profiles,
    getRelationships,
    respondToFriendRequest,
    respondToFollowRequest,
  } = useSocial()
  const [error, setError] = useState('')
  if (!account) return null

  const relationships = getRelationships(account.id)
  const friendRequests = relationships.incomingFriendRequestIds
    .map((id) => profiles.find((profile) => profile.accountId === id))
    .filter((profile): profile is SocialProfile => Boolean(profile))
  const followRequests = relationships.incomingFollowRequestIds
    .map((id) => profiles.find((profile) => profile.accountId === id))
    .filter((profile): profile is SocialProfile => Boolean(profile))
  if (!friendRequests.length && !followRequests.length) return null

  return (
    <section aria-label="Incoming social requests" className="social-request-inbox">
      <div className="social-request-heading">
        <span className="social-section-icon"><UserRoundPlus size={16} /></span>
        <div>
          <span className="social-eyebrow">YOUR COMMUNITY</span>
          <h2>Requests <small>{friendRequests.length + followRequests.length}</small></h2>
        </div>
      </div>
      {error && <p className="social-form-error" role="alert">{error}</p>}
      <div className="social-request-list">
        {friendRequests.map((profile) => (
          <div className="social-request-row" key={`friend-${profile.accountId}`}>
            <Link aria-label={`Open ${profile.displayName} profile`} className="social-person-link" to={`/player/${encodeURIComponent(profile.username)}`}>
              <SocialAvatar profile={profile} size="small" />
              <span className="social-person-copy">
                <strong>{profile.displayName}</strong>
                <small>@{profile.username} · friend request</small>
              </span>
            </Link>
            <div className="social-request-actions">
              <Button
                onClick={() => {
                  try {
                    respondToFriendRequest(profile.accountId, true)
                    setError('')
                  } catch (reason) {
                    setError(reason instanceof Error ? reason.message : 'Unable to accept this demo request.')
                  }
                }}
                size="small"
                variant="primary"
              >
                <Check size={13} /> Accept
              </Button>
              <Button
                onClick={() => {
                  try {
                    respondToFriendRequest(profile.accountId, false)
                    setError('')
                  } catch (reason) {
                    setError(reason instanceof Error ? reason.message : 'Unable to decline this demo request.')
                  }
                }}
                size="small"
                variant="outline"
              >
                Decline
              </Button>
            </div>
          </div>
        ))}
        {followRequests.map((profile) => (
          <div className="social-request-row" key={`follow-${profile.accountId}`}>
            <Link aria-label={`Open ${profile.displayName} profile`} className="social-person-link" to={`/player/${encodeURIComponent(profile.username)}`}>
              <SocialAvatar profile={profile} size="small" />
              <span className="social-person-copy">
                <strong>{profile.displayName}</strong>
                <small>@{profile.username} · follow request</small>
              </span>
            </Link>
            <div className="social-request-actions">
              <Button
                onClick={() => {
                  try {
                    respondToFollowRequest(profile.accountId, true)
                    setError('')
                  } catch (reason) {
                    setError(reason instanceof Error ? reason.message : 'Unable to accept this demo request.')
                  }
                }}
                size="small"
                variant="primary"
              >
                <Check size={13} /> Accept
              </Button>
              <Button
                onClick={() => {
                  try {
                    respondToFollowRequest(profile.accountId, false)
                    setError('')
                  } catch (reason) {
                    setError(reason instanceof Error ? reason.message : 'Unable to decline this demo request.')
                  }
                }}
                size="small"
                variant="outline"
              >
                Decline
              </Button>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

function PlayerDiscoveryCard({ profile }: { profile: SocialProfile }) {
  const {
    account,
    countAdjustmentsByAccount,
    getPrivacy,
    getRelationships,
    sendFriendRequest,
    toggleFollow,
  } = useSocial()
  const [error, setError] = useState('')
  if (!account) return null

  const relationships = getRelationships(account.id)
  const following = relationships.followingIds.includes(profile.accountId)
  const followPending = relationships.outgoingFollowRequestIds.includes(profile.accountId)
  const friend = relationships.friendIds.includes(profile.accountId)
  const friendPending = relationships.outgoingFriendRequestIds.includes(profile.accountId)
  const incomingFriendRequest = relationships.incomingFriendRequestIds.includes(profile.accountId)
  const privacy = getPrivacy(profile.accountId)
  const followerCount = Math.max(0, profile.stats.followers + (countAdjustmentsByAccount[profile.accountId]?.followers ?? 0))

  return (
    <article className={`social-discovery-card social-cover-${profile.coverTheme}`}>
      <Link aria-label={`View ${profile.displayName}'s profile`} className="social-discovery-cover" to={`/player/${encodeURIComponent(profile.username)}`}>
        <span className="social-cover-grain" />
        <span className="social-cover-monogram">{profile.username.slice(0, 1).toUpperCase()}</span>
        {profile.membership === 'Private+' && <span className="social-membership-mark">PRIVATE+</span>}
      </Link>
      <div className="social-discovery-body">
        <SocialAvatar profile={profile} size="large" />
        <div className="social-discovery-title">
          <Link to={`/player/${encodeURIComponent(profile.username)}`}>
            <strong>{profile.displayName}</strong>
          </Link>
          <span>@{profile.username}</span>
        </div>
        {privacy.showOnlineStatus
          ? <SocialPresence label={false} presence={profile.presence} />
          : <span aria-label="Presence hidden" className="social-presence-hidden" />}
      </div>
      <p className="social-discovery-bio">{profile.biography}</p>
      <div className="social-discovery-tags">
        <span>{profile.membership} <small>DEMO TIER</small></span>
        {profile.stats.publishedVideos > 0 && <span>CREATOR</span>}
        {profile.stats.competitiveMatches > 0 && <span>COMPETITIVE</span>}
      </div>
      <div className="social-discovery-meta">
        <span><strong>{formatSocialCount(followerCount)}</strong> followers</span>
        <span><strong>{profile.favoriteGameModes[0] ?? profile.stats.favoriteGameMode}</strong> · {profile.stats.favoriteVersion}</span>
      </div>
      {error && <p className="social-form-error" role="alert">{error}</p>}
      <div className="social-discovery-actions">
        <Button
          aria-pressed={following}
          onClick={() => {
            try {
              toggleFollow(profile.accountId)
              setError('')
            } catch (reason) {
              setError(reason instanceof Error ? reason.message : 'This demo connection could not be updated.')
            }
          }}
          size="small"
          variant={following ? 'outline' : 'primary'}
        >
          {following ? 'Following' : followPending ? 'Request pending' : 'Follow'}
        </Button>
        {incomingFriendRequest ? (
          <span className="social-inline-status">Request received</span>
        ) : friend ? (
          <span className="social-inline-status">Friends</span>
        ) : friendPending ? (
          <span className="social-inline-status">Request sent</span>
        ) : (
          <Button
            onClick={() => {
              try {
                sendFriendRequest(profile.accountId)
                setError('')
              } catch (reason) {
                setError(reason instanceof Error ? reason.message : 'This demo request could not be sent.')
              }
            }}
            size="small"
            variant="outline"
          >
            <UsersRound size={13} /> Add friend
          </Button>
        )}
        <Link aria-label={`Open ${profile.displayName} profile`} className="social-card-arrow" to={`/player/${encodeURIComponent(profile.username)}`}>
          <ArrowUpRight size={15} />
        </Link>
      </div>
    </article>
  )
}

export function PlayerDirectoryPage() {
  const {
    account,
    getPrivacy,
    getRelationships,
    myProfile,
    profiles,
  } = useSocial()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<DirectoryFilter>('all')
  const ownRelations = account ? getRelationships(account.id) : null
  const blockedIds = ownRelations?.blockedAccountIds ?? noBlockedIds

  const visibleProfiles = useMemo(() => profiles.filter((profile) => {
    if (profile.accountId === account?.id || blockedIds.includes(profile.accountId)) return false
    if (getPrivacy(profile.accountId).visibility === 'private') return false
    if (filter === 'creators' && profile.stats.publishedVideos === 0) return false
    if (filter === 'competitive' && profile.stats.competitiveMatches === 0) return false
    if (filter === 'following' && !ownRelations?.followingIds.includes(profile.accountId)) return false
    if (filter === 'online' && (!getPrivacy(profile.accountId).showOnlineStatus || profile.presence === 'offline')) return false
    const search = query.trim().toLowerCase()
    return !search
      || profile.displayName.toLowerCase().includes(search)
      || profile.username.toLowerCase().includes(search)
      || profile.interests.some((interest) => interest.toLowerCase().includes(search))
  }), [account?.id, blockedIds, filter, getPrivacy, ownRelations, profiles, query])

  return (
    <div className="page-content social-page social-directory-page">
      <div className="page-heading-row social-page-heading">
        <div>
          <div className="breadcrumb"><span>VLYO SOCIAL</span><i>/</i> PLAYERS</div>
          <h1>Find your people.</h1>
          <p className="page-subtitle">Minecraft players, creators, and competitors across the VLYO community.</p>
        </div>
        <div className="social-heading-actions">
          <Link className="social-profile-edit-link" to="/my-profile"><ArrowUpRight size={14} /> My profile</Link>
        </div>
      </div>

      {myProfile && (
        <section className="social-own-profile-strip">
          <SocialAvatar profile={myProfile} size="medium" />
          <div>
            <span className="social-eyebrow">YOUR VLYO IDENTITY · @{myProfile.username}</span>
            <strong>{myProfile.displayName}</strong>
            <small>{getPrivacy(myProfile.accountId).visibility === 'public' ? 'Public profile' : 'Private profile'} · Minecraft identities stay separate</small>
          </div>
          <Link to={`/player/${encodeURIComponent(myProfile.username)}`}>View profile <ArrowUpRight size={14} /></Link>
        </section>
      )}

      <IncomingRequests />

      <section className="social-directory-section">
        <div className="social-directory-toolbar">
          <div>
            <span className="social-eyebrow">COMMUNITY DIRECTORY</span>
            <h2>Players to know <small>{visibleProfiles.length}</small></h2>
          </div>
          <label className="social-search">
            <Search aria-hidden="true" size={15} />
            <input
              aria-label="Search players"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Name, username, or interest"
              value={query}
            />
          </label>
        </div>
        <div aria-label="Filter players" className="social-directory-filters" role="group">
          {([
            ['all', 'Everyone'],
            ['creators', 'Creators'],
            ['competitive', 'Competitive'],
            ['following', 'Following'],
            ['online', 'Online now'],
          ] as const).map(([id, label]) => (
            <button
              aria-pressed={filter === id}
              className={filter === id ? 'social-filter-active' : ''}
              key={id}
              onClick={() => setFilter(id)}
              type="button"
            >
              {id === 'all' && <Compass size={13} />}
              {label}
            </button>
          ))}
        </div>
        {visibleProfiles.length ? (
          <div className="social-discovery-grid">
            {visibleProfiles.map((profile) => <PlayerDiscoveryCard key={profile.accountId} profile={profile} />)}
          </div>
        ) : (
          <div className="social-empty-state">
            <span><Search size={20} /></span>
            <strong>No players found</strong>
            <p>Try a different name, interest, or directory filter.</p>
          </div>
        )}
      </section>

      <p className="social-disclaimer">Profiles, connections, presence, counts, and creator or competitive records are fictional demo data. No live social service is connected.</p>
    </div>
  )
}
