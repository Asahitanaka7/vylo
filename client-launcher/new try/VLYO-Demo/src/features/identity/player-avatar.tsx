import type { PlayerProfile } from '../../types/identity'

export function PlayerAvatar({
  profile,
  large = false,
}: {
  profile: Pick<PlayerProfile, 'username' | 'displayName' | 'avatarColor'>
  large?: boolean
}) {
  const accent = profile.avatarColor
  const dark = `color-mix(in srgb, ${accent} 32%, #10161c)`
  const light = `color-mix(in srgb, ${accent} 24%, #f0d7b1)`

  return (
    <span
      aria-label={`${profile.displayName} Minecraft skin`}
      className={`player-avatar${large ? ' player-avatar-large' : ''}`}
      role="img"
    >
      <svg aria-hidden="true" viewBox="0 0 64 128">
        <rect fill={accent} height="30" width="30" x="17" y="46" />
        <rect fill={accent} height="26" width="12" x="3" y="48" />
        <rect fill={accent} height="26" width="12" x="49" y="48" />
        <rect fill={dark} height="38" width="13" x="17" y="77" />
        <rect fill={dark} height="38" width="13" x="34" y="77" />
        <rect fill={light} height="31" width="32" x="16" y="10" />
        <rect fill={dark} height="9" width="32" x="16" y="7" />
        <rect fill={dark} height="8" width="5" x="16" y="12" />
        <rect fill={dark} height="8" width="4" x="44" y="10" />
        <rect fill="#24313a" height="3" width="4" x="22" y="24" />
        <rect fill="#24313a" height="3" width="4" x="39" y="24" />
        <rect fill="rgba(255,255,255,.15)" height="4" width="24" x="20" y="48" />
      </svg>
    </span>
  )
}
