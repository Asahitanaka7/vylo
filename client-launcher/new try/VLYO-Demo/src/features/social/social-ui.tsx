import { ArrowUpRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { SocialProfile } from '../../types/social'

export function SocialAvatar({
  profile,
  size = 'medium',
}: {
  profile: Pick<SocialProfile, 'displayName' | 'avatarColor' | 'avatarDataUrl'>
  size?: 'small' | 'medium' | 'large'
}) {
  const initials = profile.displayName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.slice(0, 1))
    .join('')
    .toUpperCase() || 'V'

  return (
    <span
      aria-label={`${profile.displayName} profile picture`}
      className={`social-avatar social-avatar-${size}`}
      style={{ backgroundColor: profile.avatarColor }}
    >
      {profile.avatarDataUrl
        ? <img alt="" src={profile.avatarDataUrl} />
        : <span aria-hidden="true">{initials}</span>}
    </span>
  )
}

export function SocialPresence({
  presence,
  label = true,
}: {
  presence: SocialProfile['presence']
  label?: boolean
}) {
  return (
    <span className={`social-presence social-presence-${presence}`}>
      <i aria-hidden="true" />
      {label && <span>{presence}</span>}
    </span>
  )
}

export function SocialPersonRow({
  profile,
  detail,
  trailing,
  showPresence = false,
}: {
  profile: SocialProfile
  detail: string
  trailing?: ReactNode
  showPresence?: boolean
}) {
  return (
    <div className="social-person-row">
      <Link aria-label={`Open ${profile.displayName} profile`} className="social-person-link" to={`/player/${encodeURIComponent(profile.username)}`}>
        <SocialAvatar profile={profile} size="small" />
        <span className="social-person-copy">
          <strong>{profile.displayName}</strong>
          <small>@{profile.username} · {detail}</small>
        </span>
        {showPresence && <SocialPresence label={false} presence={profile.presence} />}
        <ArrowUpRight aria-hidden="true" className="social-person-arrow" size={14} />
      </Link>
      {trailing && <span className="social-person-trailing">{trailing}</span>}
    </div>
  )
}
