import type { SocialCountAdjustments, SocialProfile } from '../../types/social'

export function getSocialCount(
  profile: SocialProfile,
  adjustments: SocialCountAdjustments | undefined,
  key: keyof SocialCountAdjustments,
) {
  return Math.max(0, profile.stats[key] + (adjustments?.[key] ?? 0))
}

export function formatSocialCount(value: number) {
  return new Intl.NumberFormat(undefined, {
    notation: value >= 1000 ? 'compact' : 'standard',
    maximumFractionDigits: 1,
  }).format(value)
}
