import { ArrowLeft, ArrowUpRight, LockKeyhole, Shield, UserRoundX } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../../components/ui/button'
import { useSocial } from '../../lib/social/use-social'
import type { ProfilePrivacySettings, SocialProfile } from '../../types/social'
import { SocialAvatar } from './social-ui'

type PrivacySwitch = {
  key: keyof Pick<
    ProfilePrivacySettings,
    | 'showOnlineStatus'
    | 'showMinecraftUsernames'
    | 'showLinkedAccounts'
    | 'showInventory'
    | 'showAchievements'
    | 'showActivity'
    | 'showVideos'
    | 'showServers'
    | 'showFriendsList'
  >
  title: string
  description: string
}

const privacySwitches: PrivacySwitch[] = [
  { key: 'showOnlineStatus', title: 'Online presence', description: 'Show your simulated online or away state on your public profile.' },
  { key: 'showMinecraftUsernames', title: 'Minecraft usernames', description: 'Let visitors see the player usernames you have chosen to share.' },
  { key: 'showLinkedAccounts', title: 'Linked-account details', description: 'Show Minecraft identity type and demo connection status.' },
  { key: 'showInventory', title: 'Cosmetic inventory', description: 'Show owned and equipped cosmetic previews.' },
  { key: 'showAchievements', title: 'Achievements', description: 'Show your selected milestone and achievement showcase.' },
  { key: 'showActivity', title: 'Recent activity', description: 'Show public demo activity on your profile.' },
  { key: 'showVideos', title: 'Videos and creator details', description: 'Show sample video cards, creator stats, and playlists.' },
  { key: 'showServers', title: 'Linked servers', description: 'Show server listings that you have chosen to make public.' },
  { key: 'showFriendsList', title: 'Friends list', description: 'Let visitors view the friends list and count on your profile.' },
]

function PrivacyToggle({
  checked,
  description,
  onChange,
  title,
}: {
  checked: boolean
  description: string
  onChange: () => void
  title: string
}) {
  return (
    <div className="social-privacy-row">
      <div><strong>{title}</strong><span>{description}</span></div>
      <button
        aria-checked={checked}
        aria-label={`${title}: ${checked ? 'visible' : 'hidden'}`}
        className={`social-switch${checked ? ' social-switch-on' : ''}`}
        onClick={onChange}
        role="switch"
        type="button"
      >
        <i />
      </button>
    </div>
  )
}

function RequestRow({
  profile,
  onAccept,
  onDecline,
}: {
  profile: SocialProfile
  onAccept: () => void
  onDecline: () => void
}) {
  return (
    <div className="social-safety-person-row">
      <Link aria-label={`Open ${profile.displayName} profile`} className="social-person-link" to={`/player/${encodeURIComponent(profile.username)}`}>
        <SocialAvatar profile={profile} size="small" />
        <span className="social-person-copy"><strong>{profile.displayName}</strong><small>@{profile.username} · follow request</small></span>
      </Link>
      <span className="social-safety-person-actions">
        <Button onClick={onAccept} size="small" variant="primary">Accept</Button>
        <Button onClick={onDecline} size="small" variant="outline">Decline</Button>
      </span>
    </div>
  )
}

export function ProfilePrivacyPage() {
  const {
    account,
    getRelationships,
    getPrivacy,
    profiles,
    unblockProfile,
    updatePrivacy,
    respondToFollowRequest,
  } = useSocial()
  if (!account) return null

  const privacy = getPrivacy(account.id)
  const relationships = getRelationships(account.id)
  const blockedProfiles = relationships.blockedAccountIds
    .map((id) => profiles.find((profile) => profile.accountId === id))
    .filter((profile): profile is SocialProfile => Boolean(profile))
  const incomingFollowRequests = relationships.incomingFollowRequestIds
    .map((id) => profiles.find((profile) => profile.accountId === id))
    .filter((profile): profile is SocialProfile => Boolean(profile))

  return (
    <div className="page-content social-page social-privacy-page">
      <div className="page-heading-row social-page-heading">
        <div>
          <div className="breadcrumb"><span>VLYO ACCOUNT</span><i>/</i> SOCIAL PRIVACY</div>
          <h1>Privacy, your way.</h1>
          <p className="page-subtitle">Choose what appears on your public VLYO profile. These settings never expose credentials or email.</p>
        </div>
        <Link className="social-profile-edit-link" to="/my-profile"><ArrowLeft size={14} /> Back to profile</Link>
      </div>

      <section className="social-privacy-summary">
        <span><Shield size={17} /></span>
        <div><strong>Private by design</strong><small>Social preferences apply to your public VLYO profile only. Minecraft sign-in, tokens, and account email are never displayed.</small></div>
        <span className="social-local-state">SAVED LOCALLY</span>
      </section>

      <section className="social-privacy-section">
        <div className="social-section-heading">
          <div><span className="social-eyebrow">PROFILE VISIBILITY</span><h2>Who can see your profile?</h2></div>
        </div>
        <label className="social-privacy-select-row">
          <span><strong>Profile access</strong><small>Private profiles only show basic identity details until a follow request is accepted.</small></span>
          <select
            aria-label="Profile visibility"
            onChange={(event) => updatePrivacy({ visibility: event.target.value as ProfilePrivacySettings['visibility'] })}
            value={privacy.visibility}
          >
            <option value="public">Public</option>
            <option value="private">Private</option>
          </select>
        </label>
        <div className="social-privacy-toggles">
          {privacySwitches.map(({ key, title, description }) => (
            <PrivacyToggle
              checked={privacy[key]}
              description={description}
              key={key}
              onChange={() => updatePrivacy({ [key]: !privacy[key] })}
              title={title}
            />
          ))}
        </div>
      </section>

      <section className="social-privacy-section">
        <div className="social-section-heading">
          <div><span className="social-eyebrow">SOCIAL CONNECTIONS</span><h2>Requests and messages</h2></div>
        </div>
        <label className="social-privacy-select-row">
          <span><strong>Friend requests</strong><small>Choose who may send a friend request in this local demo.</small></span>
          <select
            aria-label="Who can send friend requests"
            onChange={(event) => updatePrivacy({ friendRequestsFrom: event.target.value as ProfilePrivacySettings['friendRequestsFrom'] })}
            value={privacy.friendRequestsFrom}
          >
            <option value="everyone">Everyone</option>
            <option value="followers">People I follow</option>
            <option value="no-one">No one</option>
          </select>
        </label>
        <label className="social-privacy-select-row">
          <span><strong>Direct messages</strong><small>Messaging is not implemented; this preference previews future controls.</small></span>
          <select
            aria-label="Who can send messages"
            onChange={(event) => updatePrivacy({ messagesFrom: event.target.value as ProfilePrivacySettings['messagesFrom'] })}
            value={privacy.messagesFrom}
          >
            <option value="everyone">Everyone</option>
            <option value="friends">Friends only</option>
            <option value="no-one">No one</option>
          </select>
        </label>
      </section>

      {incomingFollowRequests.length > 0 && (
        <section className="social-privacy-section">
          <div className="social-section-heading">
            <div><span className="social-eyebrow">PRIVATE PROFILE REQUESTS</span><h2>Follow requests <small>{incomingFollowRequests.length}</small></h2></div>
          </div>
          <div className="social-safety-people-list">
            {incomingFollowRequests.map((profile) => (
              <RequestRow
                key={profile.accountId}
                onAccept={() => respondToFollowRequest(profile.accountId, true)}
                onDecline={() => respondToFollowRequest(profile.accountId, false)}
                profile={profile}
              />
            ))}
          </div>
        </section>
      )}

      <section className="social-privacy-section social-blocked-section">
        <div className="social-section-heading">
          <div><span className="social-eyebrow">ACCOUNT SAFETY</span><h2>Blocked players <small>{blockedProfiles.length}</small></h2></div>
          <UserRoundX size={17} />
        </div>
        {blockedProfiles.length ? (
          <div className="social-safety-people-list">
            {blockedProfiles.map((profile) => (
              <div className="social-safety-person-row" key={profile.accountId}>
                <Link aria-label={`Open ${profile.displayName} profile`} className="social-person-link" to={`/player/${encodeURIComponent(profile.username)}`}>
                  <SocialAvatar profile={profile} size="small" />
                  <span className="social-person-copy"><strong>{profile.displayName}</strong><small>@{profile.username} · blocked in this demo</small></span>
                </Link>
                <Button onClick={() => unblockProfile(profile.accountId)} size="small" variant="outline">Unblock</Button>
              </div>
            ))}
          </div>
        ) : (
          <div className="social-empty-line"><LockKeyhole size={15} /> No blocked profiles.</div>
        )}
        <p className="social-demo-notice">Blocking and reporting are stored only in this browser preview. No safety team or moderation service receives them.</p>
      </section>

      <Link className="social-profile-edit-link social-privacy-view-link" to="/players">Discover players <ArrowUpRight size={14} /></Link>
    </div>
  )
}
