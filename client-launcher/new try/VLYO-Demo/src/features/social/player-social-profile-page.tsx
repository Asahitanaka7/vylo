import { useState, type CSSProperties } from 'react'
import {
  Activity,
  ArrowUpRight,
  Award,
  CalendarDays,
  Check,
  Clock3,
  Compass,
  Gamepad2,
  Heart,
  LockKeyhole,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  PackageOpen,
  Play,
  Plus,
  Share2,
  ShieldAlert,
  Sparkles,
  Swords,
  UserPlus,
  UsersRound,
  Video,
  X,
} from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Button } from '../../components/ui/button'
import { useDemo } from '../../lib/use-demo'
import { useIdentity } from '../../lib/identity/use-identity'
import { useSocial } from '../../lib/social/use-social'
import type {
  AchievementCategory,
  ProfilePrivacySettings,
  SocialAchievement,
  SocialCosmetic,
  SocialProfile,
  SocialRelationList,
  SocialReportRecord,
} from '../../types/social'
import { PlayerAvatar } from '../identity/player-avatar'
import {
  SocialBlockDialog,
  SocialListDialog,
  SocialMessageDialog,
  SocialRemoveFriendDialog,
  SocialReportDialog,
} from './social-dialogs'
import {
  SocialAvatar,
  SocialPresence,
} from './social-ui'
import { formatSocialCount, getSocialCount } from './social-utils'

type ProfileTab = 'overview' | 'activity' | 'minecraft' | 'inventory' | 'achievements' | 'videos' | 'servers' | 'esports'
type InventoryFilter = 'All' | SocialCosmetic['category']

const profileTabs: { id: ProfileTab; label: string; icon: typeof Activity; future?: boolean }[] = [
  { id: 'overview', label: 'Overview', icon: Compass },
  { id: 'activity', label: 'Activity', icon: Activity },
  { id: 'minecraft', label: 'Minecraft', icon: Gamepad2 },
  { id: 'inventory', label: 'Inventory', icon: PackageOpen },
  { id: 'achievements', label: 'Achievements', icon: Award },
  { id: 'videos', label: 'Videos', icon: Video },
  { id: 'servers', label: 'Servers', icon: UsersRound },
  { id: 'esports', label: 'Esports', icon: Swords, future: true },
]

const achievementIcons: Record<SocialAchievement['icon'], typeof Sparkles> = {
  spark: Sparkles,
  compass: Compass,
  pickaxe: Gamepad2,
  camera: Video,
  trophy: Award,
  season: CalendarDays,
}

const rarityClass: Record<SocialAchievement['rarity'], string> = {
  Common: 'rarity-common',
  Uncommon: 'rarity-uncommon',
  Rare: 'rarity-rare',
  Epic: 'rarity-epic',
  Legendary: 'rarity-legendary',
}

function formatDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date)
}

function membershipDescriptor(tier: SocialProfile['membership']) {
  const descriptors = {
    Lite: 'Basic profile identity',
    Studio: 'Advanced profile customization',
    Private: 'Premium profile customization',
    'Private+': 'Exclusive profile identity',
  }
  return descriptors[tier]
}

function ProfileStatButton({
  label,
  value,
  onClick,
  disabled = false,
}: {
  label: string
  value: number
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <button
      aria-label={disabled ? `${label} hidden` : `${formatSocialCount(value)} ${label}`}
      className={`social-profile-stat${disabled ? ' social-profile-stat-disabled' : ''}`}
      disabled={disabled}
      onClick={onClick}
      type="button"
    >
      <strong>{disabled ? '—' : formatSocialCount(value)}</strong>
      <span>{disabled ? `${label} hidden` : label}</span>
    </button>
  )
}

function PrivateInformation({ label }: { label: string }) {
  return (
    <div className="social-private-notice">
      <LockKeyhole size={17} />
      <div>
        <strong>{label}</strong>
        <span>This VLYO player has chosen not to share this information.</span>
      </div>
    </div>
  )
}

function ProfileStatsStrip({ profile }: { profile: SocialProfile }) {
  const stats = [
    { label: 'Total playtime', value: `${Math.floor(profile.stats.totalPlaytimeMinutes / 60)}h ${profile.stats.totalPlaytimeMinutes % 60}m` },
    { label: 'Sessions played', value: profile.stats.sessionsPlayed.toLocaleString() },
    { label: 'Favourite version', value: profile.stats.favoriteVersion },
    { label: 'Favourite mode', value: profile.stats.favoriteGameMode },
    { label: 'Most played server', value: profile.stats.mostPlayedServer },
  ]
  return (
    <section aria-label="Player statistics" className="social-game-stats">
      <div className="social-section-heading">
        <div><span className="social-eyebrow">PLAYER HISTORY</span><h2>At a glance</h2></div>
        <span className="social-data-label">SIMULATED DEMO DATA</span>
      </div>
      <div className="social-game-stats-grid">
        {stats.map((item) => (
          <div className="social-game-stat" key={item.label}>
            <span>{item.label}</span>
            <strong>{item.value}</strong>
          </div>
        ))}
        <div className="social-game-stat social-game-stat-pvp">
          <span>PvP record</span>
          <strong>{profile.stats.pvpWins.toLocaleString()}W <i>·</i> {profile.stats.pvpLosses.toLocaleString()}L</strong>
          <small>Self-reported · not verified</small>
        </div>
      </div>
    </section>
  )
}

function SocialSkinPreview({
  identity,
  ownPlayer,
}: {
  identity: SocialProfile['minecraftIdentities'][number]
  ownPlayer: ReturnType<typeof useIdentity>['playerProfiles'][number] | null
}) {
  return ownPlayer ? (
    <PlayerAvatar large profile={ownPlayer} />
  ) : (
    <span
      aria-label={`${identity.username} demo Minecraft skin`}
      className="social-skin-preview"
      role="img"
      style={{ '--skin-tone': identity.avatarColor } as CSSProperties}
    >
      <i />
      <b />
      <em />
    </span>
  )
}

function MinecraftIdentityCard({
  identity,
  ownPlayer,
  featured,
  privacy,
  isOwner,
}: {
  identity: SocialProfile['minecraftIdentities'][number]
  ownPlayer: ReturnType<typeof useIdentity>['playerProfiles'][number] | null
  featured: boolean
  privacy: ProfilePrivacySettings
  isOwner: boolean
}) {
  const showUsername = isOwner || privacy.showMinecraftUsernames
  const showAccountType = isOwner || privacy.showLinkedAccounts
  return (
    <article className={`social-minecraft-card${featured ? ' social-minecraft-card-featured' : ''}`}>
      <div className="social-minecraft-portrait">
        <SocialSkinPreview identity={identity} ownPlayer={ownPlayer} />
        {featured && <span className="social-featured-label"><Sparkles size={11} /> FEATURED</span>}
      </div>
      <div className="social-minecraft-copy">
        <div className="social-minecraft-title">
          <strong>{showUsername ? identity.username : 'Minecraft username hidden'}</strong>
          {showAccountType && (
            <span className={`social-account-type ${identity.accountType === 'offline' ? 'social-account-offline' : ''}`}>
              {identity.accountType === 'offline' ? 'OFFLINE' : 'MICROSOFT · DEMO LINK'}
            </span>
          )}
        </div>
        <span>{identity.edition} · {identity.favoriteVersion} · {identity.preferredModloader}</span>
        <div className="social-interest-list">
          {identity.favoriteGameModes.map((mode) => <span key={mode}>{mode}</span>)}
        </div>
        <details className="social-minecraft-details">
          <summary>Identity details</summary>
          {showUsername && showAccountType
            ? <><span>UUID: {identity.uuid ?? 'Unavailable for offline identity'}</span><small>Demo identity · no Microsoft sign-in or ownership verification.</small></>
            : <span>Identity details are hidden by this player.</span>}
        </details>
      </div>
    </article>
  )
}

function MinecraftTab({
  profile,
  privacy,
  isOwner,
  localMinecraftProfiles,
}: {
  profile: SocialProfile
  privacy: ProfilePrivacySettings
  isOwner: boolean
  localMinecraftProfiles: ReturnType<typeof useIdentity>['playerProfiles']
}) {
  if (!isOwner && !privacy.showLinkedAccounts) {
    return <PrivateInformation label="Minecraft identity details are hidden" />
  }
  return (
    <div className="social-tab-content">
      <section className="social-section">
        <div className="social-section-heading">
          <div><span className="social-eyebrow">GAMING IDENTITIES</span><h2>Minecraft profiles</h2></div>
          <span className="social-data-label">VLYO ACCOUNT · DEMO</span>
        </div>
        {profile.minecraftIdentities.length ? (
          <div className="social-minecraft-list">
            {profile.minecraftIdentities.map((identity) => (
              <MinecraftIdentityCard
                featured={profile.featuredMinecraftIdentityId === identity.id}
                identity={identity}
                isOwner={isOwner}
                key={identity.id}
                ownPlayer={isOwner ? localMinecraftProfiles.find((item) => item.id === identity.id) ?? null : null}
                privacy={privacy}
              />
            ))}
          </div>
        ) : (
          <div className="social-empty-state"><span><Gamepad2 size={20} /></span><strong>No public Minecraft identities</strong><p>The player can add or reveal profiles in their VLYO account settings.</p></div>
        )}
        <p className="social-demo-notice">Minecraft usernames and UUIDs shown here are sample data. Microsoft ownership is not verified; OFFLINE profiles do not authenticate Minecraft ownership.</p>
      </section>

      <ProfileStatsStrip profile={profile} />

      <section className="social-section">
        <div className="social-section-heading"><div><span className="social-eyebrow">PREFERENCES</span><h2>How they play</h2></div></div>
        <div className="social-preference-groups">
          <div><span>Favourite games</span><div className="social-interest-list">{profile.favoriteGames.map((game) => <span key={game}>{game}</span>)}</div></div>
          <div><span>Game modes</span><div className="social-interest-list">{profile.favoriteGameModes.map((mode) => <span key={mode}>{mode}</span>)}</div></div>
          <div><span>Gaming interests</span><div className="social-interest-list">{profile.interests.map((interest) => <span key={interest}>{interest}</span>)}</div></div>
        </div>
      </section>
    </div>
  )
}

function AchievementCard({
  achievement,
  featured,
}: {
  achievement: SocialAchievement
  featured: boolean
}) {
  const Icon = achievementIcons[achievement.icon]
  return (
    <article className={`social-achievement-card${featured ? ' social-achievement-featured' : ''}`}>
      <span className={`social-achievement-icon ${rarityClass[achievement.rarity]}`}><Icon size={17} /></span>
      <div className="social-achievement-copy">
        <div className="social-achievement-title">
          <strong>{achievement.name}</strong>
          {featured && <span>FEATURED</span>}
        </div>
        <p>{achievement.description}</p>
        <div className="social-achievement-meta">
          <span>{achievement.category}</span>
          <span>{achievement.rarity}</span>
          <span>{formatDate(achievement.unlockedAt)}</span>
        </div>
      </div>
      <span className="social-demo-pill">{achievement.verified ? 'VERIFIED DEMO' : 'DEMO · UNVERIFIED'}</span>
    </article>
  )
}

function AchievementsTab({
  profile,
  privacy,
  isOwner,
}: {
  profile: SocialProfile
  privacy: ProfilePrivacySettings
  isOwner: boolean
}) {
  const [category, setCategory] = useState<'All' | AchievementCategory>('All')
  if (!isOwner && !privacy.showAchievements) return <PrivateInformation label="Achievements are hidden" />
  const categories: ('All' | AchievementCategory)[] = [
    'All', 'VLYO milestone', 'Community', 'Minecraft', 'Creator', 'Esports', 'Seasonal',
  ]
  const achievements = profile.achievements.filter((item) => category === 'All' || item.category === category)
  return (
    <div className="social-tab-content">
      <section className="social-section">
        <div className="social-section-heading">
          <div><span className="social-eyebrow">BADGES & MILESTONES</span><h2>Achievements <small>{profile.achievements.length}</small></h2></div>
          <span className="social-data-label">DEMO SHOWCASE</span>
        </div>
        <div aria-label="Achievement category" className="social-category-filters" role="group">
          {categories.map((item) => (
            <button aria-pressed={category === item} key={item} onClick={() => setCategory(item)} type="button">{item}</button>
          ))}
        </div>
        {achievements.length ? (
          <div className="social-achievement-list">
            {achievements.map((item) => (
              <AchievementCard
                achievement={item}
                featured={profile.featuredAchievementIds.includes(item.id)}
                key={item.id}
              />
            ))}
          </div>
        ) : (
          <div className="social-empty-state"><span><Award size={20} /></span><strong>No achievements in this category</strong><p>More profile milestones can be added as VLYO grows.</p></div>
        )}
        <p className="social-demo-notice">All achievements are fictional or self-reported demo entries. None have been verified by Minecraft or a VLYO service.</p>
      </section>
    </div>
  )
}

function CosmeticCard({
  cosmetic,
  isOwner,
  equipped,
}: {
  cosmetic: SocialCosmetic
  isOwner: boolean
  equipped: boolean
}) {
  if (!cosmetic.public && !isOwner) {
    return (
      <article className="social-cosmetic-card social-cosmetic-hidden">
        <span className="social-cosmetic-art"><LockKeyhole size={17} /></span>
        <div><strong>Cosmetic hidden</strong><span>Hidden from public view</span></div>
      </article>
    )
  }
  return (
    <article className={`social-cosmetic-card${equipped ? ' social-cosmetic-equipped' : ''}`}>
      <span className="social-cosmetic-art" style={{ '--cosmetic-color': cosmetic.color } as CSSProperties}>
        <i />
        <b />
        <em />
      </span>
      <div className="social-cosmetic-copy">
        <div><strong>{cosmetic.name}</strong>{equipped && <span className="social-equipped-label"><Check size={10} /> EQUIPPED</span>}</div>
        <span>{cosmetic.category} · {cosmetic.rarity}</span>
        <small>{cosmetic.owned ? 'Owned by this VLYO account' : 'Not owned · Shop preview'}</small>
      </div>
      <span className={`social-ownership-status${cosmetic.owned ? ' social-ownership-owned' : ''}`}>
        {cosmetic.owned ? 'OWNED' : 'NOT OWNED'}
      </span>
    </article>
  )
}

function InventoryTab({
  profile,
  privacy,
  isOwner,
}: {
  profile: SocialProfile
  privacy: ProfilePrivacySettings
  isOwner: boolean
}) {
  const [category, setCategory] = useState<InventoryFilter>('All')
  if (!isOwner && !privacy.showInventory) return <PrivateInformation label="Inventory is hidden from public view" />
  const categories: InventoryFilter[] = ['All', 'Pets', 'Wings', 'Bodywear', 'Companions', 'Suits', 'Effects', 'Bundles']
  const visibleItems = profile.cosmetics.filter((item) => category === 'All' || item.category === category)
  const owned = visibleItems.filter((item) => item.owned && (isOwner || item.public))
  const hiddenCount = visibleItems.filter((item) => item.owned && !item.public).length
  const notOwned = visibleItems.filter((item) => !item.owned)
  return (
    <div className="social-tab-content">
      <section className="social-section">
        <div className="social-section-heading">
          <div><span className="social-eyebrow">ACCOUNT-LEVEL COSMETICS</span><h2>Inventory <small>{profile.cosmetics.filter((item) => item.owned).length} owned</small></h2></div>
          <span className="social-data-label">LOADOUT · {profile.equippedLoadoutName}</span>
        </div>
        <p className="social-inline-note">Cosmetic ownership belongs to the VLYO account, not a local Minecraft installation. Membership does not automatically include Shop items.</p>
        <div aria-label="Cosmetic categories" className="social-category-filters" role="group">
          {categories.map((item) => (
            <button aria-pressed={category === item} key={item} onClick={() => setCategory(item)} type="button">{item}</button>
          ))}
        </div>
        <div className="social-inventory-list">
          {owned.map((item) => (
            <CosmeticCard
              cosmetic={item}
              equipped={item.equipped || profile.featuredCosmeticIds.includes(item.id)}
              isOwner={isOwner}
              key={item.id}
            />
          ))}
          {!isOwner && hiddenCount > 0 && (
            <article className="social-cosmetic-hidden-summary">
              <LockKeyhole size={14} /> {hiddenCount} owned item{hiddenCount === 1 ? '' : 's'} hidden from public view
            </article>
          )}
        </div>
        {notOwned.length > 0 && (
          <div className="social-shop-preview">
            <div className="social-subsection-heading"><span>VLYO SHOP · PLANNED</span><small>Catalog preview · no purchases or ownership verification</small></div>
            <div className="social-inventory-list">
              {notOwned.map((item) => <CosmeticCard cosmetic={item} equipped={false} isOwner={isOwner} key={item.id} />)}
            </div>
          </div>
        )}
        {!owned.length && !hiddenCount && !notOwned.length && (
          <div className="social-empty-state"><span><PackageOpen size={20} /></span><strong>No items in this category</strong><p>Owned cosmetics will appear here when the VLYO inventory service is available.</p></div>
        )}
        <p className="social-demo-notice">Cosmetic previews are original visual-only concepts. No purchase, account ownership, or gameplay effect is connected.</p>
      </section>
    </div>
  )
}

function OverviewTab({
  profile,
  privacy,
  isOwner,
  onSelectTab,
}: {
  profile: SocialProfile
  privacy: ProfilePrivacySettings
  isOwner: boolean
  onSelectTab: (tab: ProfileTab) => void
}) {
  const featuredIdentity = profile.minecraftIdentities.find((item) => item.id === profile.featuredMinecraftIdentityId)
  const featuredAchievements = profile.featuredAchievementIds
    .map((id) => profile.achievements.find((item) => item.id === id))
    .filter((item): item is SocialAchievement => Boolean(item))
  const featuredCosmetics = profile.featuredCosmeticIds
    .map((id) => profile.cosmetics.find((item) => item.id === id))
    .filter((item): item is SocialCosmetic => Boolean(item))
  const featuredVideo = profile.featuredVideoIds
    .map((id) => profile.videos.find((item) => item.id === id))
    .find((item) => item !== undefined)
  return (
    <div className="social-tab-content">
      <ProfileStatsStrip profile={profile} />
      <div className="social-overview-grid">
        <section className="social-panel">
          <div className="social-section-heading">
            <div><span className="social-eyebrow">A LITTLE ABOUT</span><h2>Player bio</h2></div>
          </div>
          <p className="social-profile-bio">{profile.biography || 'This player has not written a bio yet.'}</p>
          <div className="social-profile-details">
            {profile.location && <span><MapPin size={13} /> {profile.location}</span>}
            <span><CalendarDays size={13} /> Member since {formatDate(profile.createdAt)}</span>
            <span><Gamepad2 size={13} /> {membershipDescriptor(profile.membership)}</span>
          </div>
          <div className="social-interest-list social-overview-interests">
            {[...new Set([...profile.interests, ...profile.favoriteGameModes])].slice(0, 7).map((interest) => <span key={interest}>{interest}</span>)}
          </div>
        </section>

        <section className="social-panel social-featured-minecraft">
          <div className="social-section-heading">
            <div><span className="social-eyebrow">GAMING IDENTITY</span><h2>Featured Minecraft player</h2></div>
            <button className="social-text-action" onClick={() => onSelectTab('minecraft')} type="button">View identities <ArrowUpRight size={13} /></button>
          </div>
          {!isOwner && !privacy.showLinkedAccounts ? (
            <PrivateInformation label="Minecraft identity details are hidden" />
          ) : featuredIdentity ? (
            <div className="social-overview-identity">
              <span className="social-skin-preview" style={{ '--skin-tone': featuredIdentity.avatarColor } as CSSProperties}><i /><b /><em /></span>
              <div>
                <strong>{isOwner || privacy.showMinecraftUsernames ? featuredIdentity.username : 'Minecraft username hidden'}</strong>
                {isOwner || privacy.showLinkedAccounts
                  ? <span>{featuredIdentity.accountType === 'offline' ? 'OFFLINE PROFILE' : 'MICROSOFT · DEMO LINK'}</span>
                  : <span>Linked account details hidden</span>}
                <small>{featuredIdentity.favoriteVersion} · {featuredIdentity.preferredModloader}</small>
              </div>
              <span className="social-demo-pill">DEMO</span>
            </div>
          ) : (
            <div className="social-empty-line"><Gamepad2 size={15} /> No Minecraft identity featured.</div>
          )}
          <p className="social-demo-notice">Minecraft connection and ownership are not verified in this preview.</p>
        </section>
      </div>

      <div className="social-overview-grid">
        <section className="social-panel">
          <div className="social-section-heading">
            <div><span className="social-eyebrow">MILESTONES</span><h2>Featured achievements</h2></div>
            <button className="social-text-action" onClick={() => onSelectTab('achievements')} type="button">All achievements <ArrowUpRight size={13} /></button>
          </div>
          {!isOwner && !privacy.showAchievements ? <PrivateInformation label="Achievements are hidden" /> : (
            <div className="social-featured-achievements">
              {featuredAchievements.length
                ? featuredAchievements.map((item) => <AchievementCard achievement={item} featured key={item.id} />)
                : <div className="social-empty-line"><Award size={15} /> No achievements featured yet.</div>}
            </div>
          )}
        </section>

        <section className="social-panel">
          <div className="social-section-heading">
            <div><span className="social-eyebrow">CREATOR JOURNEY</span><h2>Featured content</h2></div>
            <button className="social-text-action" onClick={() => onSelectTab('videos')} type="button">Videos <ArrowUpRight size={13} /></button>
          </div>
          {!isOwner && !privacy.showVideos ? (
            <PrivateInformation label="Videos are hidden" />
          ) : featuredVideo ? (
            <div className={`social-video-card social-video-${featuredVideo.artwork}`}>
              <span className="social-video-play"><Play size={15} fill="currentColor" /></span>
              <div><span>PINNED · DEMO CONTENT</span><strong>{featuredVideo.title}</strong><small>{formatSocialCount(featuredVideo.views)} sample views · {formatSocialCount(featuredVideo.likes)} sample likes</small></div>
            </div>
          ) : (
            <div className="social-empty-line"><Video size={15} /> No public video featured.</div>
          )}
          <div className="social-creator-status"><span>Monetization eligibility</span><strong>Not assessed · demo</strong></div>
          <p className="social-inline-note">Membership does not grant cosmetics or creator monetization. Reels and payments are not connected.</p>
        </section>
      </div>

      {featuredCosmetics.length > 0 && (
        <section className="social-section social-featured-cosmetics">
          <div className="social-section-heading">
            <div><span className="social-eyebrow">EQUIPPED APPEARANCE</span><h2>Featured cosmetics</h2></div>
            <button className="social-text-action" onClick={() => onSelectTab('inventory')} type="button">Open inventory <ArrowUpRight size={13} /></button>
          </div>
          {!isOwner && !privacy.showInventory ? <PrivateInformation label="Inventory is hidden from public view" /> : (
            <div className="social-featured-cosmetic-grid">
              {featuredCosmetics.map((item) => <CosmeticCard cosmetic={item} equipped={item.equipped} isOwner={isOwner} key={item.id} />)}
            </div>
          )}
        </section>
      )}

      {privacy.showActivity || isOwner ? (
        <ActivityList profile={profile} limit={3} />
      ) : (
        <PrivateInformation label="Recent activity is hidden" />
      )}
    </div>
  )
}

function ActivityList({ profile, limit }: { profile: SocialProfile; limit?: number }) {
  const publicActivity = profile.activity.filter((item) => item.public).slice(0, limit)
  return (
    <section className="social-section">
      <div className="social-section-heading">
        <div><span className="social-eyebrow">RECENT MOMENTS</span><h2>Activity</h2></div>
        {limit && <span className="social-data-label">SIMULATED</span>}
      </div>
      {publicActivity.length ? (
        <div className="social-activity-list">
          {publicActivity.map((item) => (
            <article className="social-activity-item" key={item.id}>
              <span className={`social-activity-mark activity-${item.kind}`}><Activity size={13} /></span>
              <div><strong>{item.title}</strong><p>{item.detail}</p><small>{formatDate(item.date)} · DEMO ACTIVITY</small></div>
            </article>
          ))}
        </div>
      ) : <div className="social-empty-line"><Clock3 size={15} /> No public activity to show.</div>}
    </section>
  )
}

function VideosTab({ profile }: { profile: SocialProfile }) {
  const publicVideos = profile.videos.filter((item) => item.public)
  return (
    <div className="social-tab-content">
      <section className="social-section">
        <div className="social-section-heading">
          <div><span className="social-eyebrow">CREATOR PROFILE</span><h2>Videos <small>{profile.stats.publishedVideos}</small></h2></div>
          <span className="social-coming-soon-label">REELS · NOT CONNECTED</span>
        </div>
        <div className="social-creator-summary">
          <div><span>Total likes</span><strong>{formatSocialCount(profile.stats.totalLikes)} <small>sample</small></strong></div>
          <div><span>Published videos</span><strong>{profile.stats.publishedVideos} <small>demo</small></strong></div>
          <div><span>Monetization</span><strong>Not assessed <small>demo</small></strong></div>
        </div>
        <p className="social-demo-notice">These video cards are fictional profile previews. VLYO Reels playback, uploads, analytics, creator products, business contact, and payments are not connected.</p>
        <div className="social-video-grid">
          {publicVideos.map((item) => (
            <article className={`social-video-tile social-video-${item.artwork}`} key={item.id}>
              <div className="social-video-art">
                <span className="social-video-play"><Play size={16} fill="currentColor" /></span>
                {item.pinned && <span className="social-video-pinned">PINNED</span>}
                <small>DEMO · NO PLAYBACK</small>
              </div>
              <div className="social-video-tile-copy">
                <strong>{item.title}</strong>
                <p>{item.description}</p>
                <span>{formatSocialCount(item.views)} sample views <i>·</i> {formatSocialCount(item.likes)} sample likes</span>
              </div>
            </article>
          ))}
        </div>
        {!publicVideos.length && <div className="social-empty-line"><Video size={15} /> No public video previews.</div>}
        <div className="social-creator-footer">
          <span><PackageOpen size={14} /> Playlists: {profile.creator.featuredPlaylists.join(' · ') || 'None added yet'}</span>
          <span>{profile.creator.businessContactAvailable ? 'Business contact · demo only' : 'Business contact · Coming Soon'}</span>
          <span>Creator products · planned</span>
        </div>
      </section>
    </div>
  )
}

function ServersTab({ profile }: { profile: SocialProfile }) {
  const publicServers = profile.servers.filter((item) => item.public)
  return (
    <div className="social-tab-content">
      <section className="social-section">
        <div className="social-section-heading">
          <div><span className="social-eyebrow">COMMUNITIES THEY CHOSE TO SHARE</span><h2>Servers <small>{profile.servers.length}</small></h2></div>
          <span className="social-coming-soon-label">DISCOVERY · PLANNED</span>
        </div>
        <p className="social-demo-notice">Only sample server listings are shown. Ownership, online status, capacity and server addresses are not verified or connected.</p>
        {publicServers.length ? (
          <div className="social-server-list">
            {publicServers.map((item) => (
              <article className="social-server-card" key={item.id}>
                <span className="social-server-mark"><Gamepad2 size={19} /></span>
                <div className="social-server-copy">
                  <div><strong>{item.name}</strong><span className="social-unverified-label">SAMPLE · UNVERIFIED</span></div>
                  <p>{item.description}</p>
                  <div className="social-server-meta">
                    <span>{item.gameMode}</span><span>Java Edition</span><span>{item.versions.join(', ')}</span>
                  </div>
                  <small>Website, community, live status and address are not connected in this demo.</small>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="social-empty-state"><span><Gamepad2 size={20} /></span><strong>No public servers linked</strong><p>Players choose which communities they share.</p></div>
        )}
      </section>
    </div>
  )
}

function EsportsTab({ profile }: { profile: SocialProfile }) {
  return (
    <div className="social-tab-content">
      <section className="social-esports-preview">
        <span className="social-esports-icon"><Swords size={19} /></span>
        <span className="social-coming-soon-label">COMING SOON · PLANNED SERVICE</span>
        <h2>Competitive identity, built on fair play.</h2>
        <p>VLYO Esports is a future service. Membership and cosmetics will not provide competitive advantages.</p>
        <div className="social-esports-stats">
          <div><span>Matches · sample</span><strong>{profile.stats.competitiveMatches}</strong></div>
          <div><span>Win / loss · sample</span><strong>{profile.stats.pvpWins} / {profile.stats.pvpLosses}</strong></div>
          <div><span>Tournament records</span><strong>{profile.stats.tournamentHistory.length}</strong></div>
        </div>
        {profile.stats.tournamentHistory.length > 0 ? (
          <div className="social-tournament-list">
            {profile.stats.tournamentHistory.map((entry) => <span key={entry}><Award size={13} /> {entry} · unverified sample</span>)}
          </div>
        ) : <p className="social-inline-note">No sample tournament records are listed.</p>}
        <p className="social-demo-notice">No matches, rankings, teams, prizes, anti-cheat checks, or tournament results are connected or verified.</p>
      </section>
    </div>
  )
}

function PrivateProfileView({
  profile,
  isFollowing,
  onFollow,
}: {
  profile: SocialProfile
  isFollowing: boolean
  onFollow: () => void
}) {
  const [error, setError] = useState('')
  const { account, getRelationships } = useSocial()
  const pending = getRelationships(account?.id ?? '').outgoingFollowRequestIds.includes(profile.accountId)
  return (
    <div className="social-private-profile">
      <span className="social-private-lock"><LockKeyhole size={22} /></span>
      <span className="social-eyebrow">PRIVATE VLYO PROFILE</span>
      <h2>This player keeps their profile private.</h2>
      <p>Follow them to see the profile details they choose to share. Minecraft accounts, inventory, and activity remain separate and protected by their privacy settings.</p>
      <div className="social-private-profile-meta"><SocialAvatar profile={profile} size="medium" /><span><strong>{profile.displayName}</strong><small>@{profile.username}</small></span></div>
      <Button
        onClick={() => {
          try {
            onFollow()
            setError('')
          } catch (reason) {
            setError(reason instanceof Error ? reason.message : 'The demo follow request could not be sent.')
          }
        }}
        variant="primary"
      >
        {isFollowing ? 'Following' : pending ? 'Cancel follow request' : <><UserPlus size={14} /> Request to follow</>}
      </Button>
      {error && <p className="social-form-error" role="alert">{error}</p>}
      <p className="social-demo-notice">The profile setting is simulated in this browser. No real notification is sent.</p>
    </div>
  )
}

export function PlayerSocialProfilePage({ ownProfile = false }: { ownProfile?: boolean }) {
  const { username: routeUsername = '' } = useParams()
  const navigate = useNavigate()
  const { notify } = useDemo()
  const { playerProfiles } = useIdentity()
  const {
    account,
    countAdjustmentsByAccount,
    getPrivacy,
    getRelationships,
    getProfileByUsername,
    myProfile,
    privacyByAccount,
    profiles,
    relationshipsByAccount,
    toggleFollow,
    sendFriendRequest,
    respondToFriendRequest,
    cancelFriendRequest,
    removeFriend,
    blockProfile,
    reportProfile,
    setPresence,
  } = useSocial()
  const [tab, setTab] = useState<ProfileTab>('overview')
  const [openedList, setOpenedList] = useState<SocialRelationList | null>(null)
  const [reportOpen, setReportOpen] = useState(false)
  const [blockOpen, setBlockOpen] = useState(false)
  const [messageOpen, setMessageOpen] = useState(false)
  const [removeFriendOpen, setRemoveFriendOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [actionError, setActionError] = useState('')

  const routeProfile = ownProfile ? myProfile : getProfileByUsername(routeUsername)
  const profile = routeProfile?.accountId === account?.id ? myProfile : routeProfile
  const targetProfileId = profile?.accountId
  const listProfiles = (() => {
    if (!openedList || !targetProfileId || !account) return []
    const targetRelations = getRelationships(targetProfileId)
    let ids: string[]
    if (openedList === 'following' || openedList === 'friends') {
      ids = targetRelations[openedList === 'following' ? 'followingIds' : 'friendIds']
    } else {
      ids = profiles
        .filter((item) => relationshipsByAccount[item.accountId]?.followingIds.includes(targetProfileId))
        .map((item) => item.accountId)
    }
    return ids
      .filter((id) => id !== account.id)
      .map((id) => profiles.find((item) => item.accountId === id))
      .filter((item): item is SocialProfile => Boolean(item))
  })()

  if (!profile || !account) {
    return (
      <div className="page-content social-page">
        <div className="social-not-found">
          <span><Compass size={20} /></span>
          <h1>Player not found</h1>
          <p>This VLYO profile is not available in the local demo directory.</p>
          <Link to="/players">Back to players <ArrowUpRight size={14} /></Link>
        </div>
      </div>
    )
  }

  const isOwner = account.id === profile.accountId
  const privacy = getPrivacy(profile.accountId)
  const viewerRelations = getRelationships(account.id)
  const profileRelations = getRelationships(profile.accountId)
  const viewerIsBlocked = !isOwner && (
    viewerRelations.blockedAccountIds.includes(profile.accountId)
    || profileRelations.blockedAccountIds.includes(account.id)
  )
  const isFollowing = viewerRelations.followingIds.includes(profile.accountId)
  const followPending = viewerRelations.outgoingFollowRequestIds.includes(profile.accountId)
  const isFriend = viewerRelations.friendIds.includes(profile.accountId)
  const friendRequestIncoming = viewerRelations.incomingFriendRequestIds.includes(profile.accountId)
  const friendRequestOutgoing = viewerRelations.outgoingFriendRequestIds.includes(profile.accountId)
  const friendRequestClosed = privacy.friendRequestsFrom === 'no-one'
    || (privacy.friendRequestsFrom === 'followers' && !isFollowing)
  const messagesClosed = privacy.messagesFrom === 'no-one'
    || (privacy.messagesFrom === 'friends' && !isFriend)

  const copyProfileLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      notify('Profile link copied from the local preview.', 'success')
    } catch {
      notify('Clipboard access is unavailable in this browser. You can copy the profile URL from the address bar.', 'warning')
    }
    setMenuOpen(false)
  }

  const stats = {
    followers: getSocialCount(profile, countAdjustmentsByAccount[profile.accountId], 'followers'),
    following: getSocialCount(profile, countAdjustmentsByAccount[profile.accountId], 'following'),
    friends: getSocialCount(profile, countAdjustmentsByAccount[profile.accountId], 'friends'),
  }

  if (viewerIsBlocked) {
    return (
      <div className="page-content social-page">
        <div className="social-private-profile social-unavailable-profile">
          <span className="social-private-lock"><ShieldAlert size={22} /></span>
          <span className="social-eyebrow">PROFILE UNAVAILABLE</span>
          <h2>This player profile is not available.</h2>
          <p>Blocked profiles and players who have blocked you are not shown in this demo.</p>
          {viewerRelations.blockedAccountIds.includes(profile.accountId) && <Link to="/profile/privacy">Manage blocked profiles <ArrowUpRight size={14} /></Link>}
          <Link to="/players">Back to players <ArrowUpRight size={14} /></Link>
        </div>
      </div>
    )
  }

  if (!isOwner && privacy.visibility === 'private') {
    return (
      <div className="page-content social-page">
        <div className="page-heading-row social-page-heading">
          <div><div className="breadcrumb"><span>VLYO SOCIAL</span><i>/</i> PRIVATE PROFILE</div><h1>Player profile</h1></div>
          <Link className="social-profile-edit-link" to="/players">Discover players <ArrowUpRight size={14} /></Link>
        </div>
        <PrivateProfileView
          isFollowing={isFollowing}
          onFollow={() => toggleFollow(profile.accountId)}
          profile={profile}
        />
      </div>
    )
  }

  const relationList = (type: SocialRelationList) => {
    if (type === 'friends' && !privacy.showFriendsList && !isOwner) return
    setOpenedList(type)
  }

  const friendAction = () => {
    try {
      if (friendRequestIncoming) {
        respondToFriendRequest(profile.accountId, true)
      } else if (friendRequestOutgoing) {
        cancelFriendRequest(profile.accountId)
      } else if (isFriend) {
        setRemoveFriendOpen(true)
      } else {
        sendFriendRequest(profile.accountId)
      }
      setActionError('')
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : 'The demo friend action could not be completed.')
    }
  }

  const declineFriendRequest = () => {
    try {
      respondToFriendRequest(profile.accountId, false)
      setActionError('')
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : 'The demo friend action could not be completed.')
    }
  }

  const tabList = profileTabs

  return (
    <div className={`page-content social-page social-profile-page social-layout-${profile.layout}`}>
      <div className="page-heading-row social-page-heading">
        <div>
          <div className="breadcrumb"><span>VLYO SOCIAL</span><i>/</i> PLAYER PROFILE</div>
          <h1>{isOwner ? 'Your gaming identity.' : 'Player profile.'}</h1>
          <p className="page-subtitle">One VLYO identity, connected to the games and communities you choose.</p>
        </div>
        <div className="social-heading-actions">
          <Link className="social-profile-edit-link" to="/players"><Compass size={14} /> Discover players</Link>
          {isOwner && <Link className="social-profile-edit-link" to="/profile/privacy"><LockKeyhole size={14} /> Privacy</Link>}
        </div>
      </div>

      <header className={`social-profile-hero social-cover-${profile.coverTheme}`}>
        <div
          aria-hidden="true"
          className="social-profile-cover"
          style={profile.coverDataUrl ? { backgroundImage: `linear-gradient(90deg, rgba(10, 15, 20, .84), rgba(10, 15, 20, .12)), url("${profile.coverDataUrl}")` } : undefined}
        >
          <span className="social-cover-grain" />
          <span className="social-cover-wordmark">{profile.username.slice(0, 1).toUpperCase()}</span>
          {profile.membership === 'Private+' && <span className="social-frame-mark">PRIVATE+ · DEMO IDENTITY</span>}
        </div>
        <div className="social-profile-hero-content">
          <SocialAvatar profile={profile} size="large" />
          <div className="social-profile-primary">
            <div className="social-profile-name-line">
              <h2>{profile.displayName}</h2>
              {profile.verificationStatus === 'demo-only' && <span className="social-demo-only-badge">DEMO · UNVERIFIED</span>}
              <span className={`social-membership-badge membership-${profile.membership.toLowerCase().replace('+', 'plus')}`}>{profile.membership} <small>DEMO TIER</small></span>
            </div>
            <span className="social-profile-handle">@{profile.username}</span>
            <p>{profile.biography}</p>
            <div className="social-profile-meta">
              {privacy.showOnlineStatus || isOwner
                ? <SocialPresence presence={profile.presence} />
                : <span className="social-presence-hidden"><LockKeyhole size={12} /> Presence hidden</span>}
              {profile.location && <span><MapPin size={12} /> {profile.location}</span>}
              <span><CalendarDays size={12} /> Joined {formatDate(profile.createdAt)}</span>
              <span className="social-membership-detail">{membershipDescriptor(profile.membership)}</span>
            </div>
          </div>
          <div className="social-profile-actions">
            {isOwner ? (
              <>
                <Link className="button button-primary button-md" to="/profile/edit"><Plus size={14} /> Edit profile</Link>
                <label className="social-presence-control">
                  <span>Status</span>
                  <select
                    aria-label="Set demo presence"
                    onChange={(event) => {
                      setPresence(event.target.value as SocialProfile['presence'])
                    }}
                    value={profile.presence}
                  >
                    <option value="online">Online · demo</option>
                    <option value="away">Away · demo</option>
                    <option value="offline">Appear offline · demo</option>
                  </select>
                </label>
              </>
            ) : (
              <>
                <Button
                  aria-pressed={isFollowing}
                  onClick={() => {
                    try {
                      toggleFollow(profile.accountId)
                      setActionError('')
                    } catch (reason) {
                      setActionError(reason instanceof Error ? reason.message : 'The follow action could not be completed.')
                    }
                  }}
                  variant={isFollowing ? 'outline' : 'primary'}
                >
                  {isFollowing ? <><Check size={14} /> Following</> : followPending ? 'Cancel request' : <><Plus size={14} /> Follow</>}
                </Button>
                <Button
                  disabled={messagesClosed}
                  onClick={() => setMessageOpen(true)}
                  title={messagesClosed ? 'This player is not accepting demo messages from you.' : 'Direct messaging is coming soon'}
                  variant="outline"
                >
                  <MessageCircle size={14} /> {messagesClosed ? 'Message closed' : 'Message'}
                </Button>
                {friendRequestIncoming ? (
                  <div className="social-friend-request-actions">
                    <Button onClick={friendAction} variant="outline"><Check size={13} /> Accept</Button>
                    <Button onClick={declineFriendRequest} size="icon" title="Decline friend request" variant="outline"><X size={14} /></Button>
                  </div>
                ) : (
                  <Button
                    disabled={friendRequestClosed && !friendRequestOutgoing && !isFriend}
                    onClick={friendAction}
                    title={friendRequestClosed ? 'This player is not accepting friend requests from this account.' : undefined}
                    variant="outline"
                  >
                    {isFriend ? <><UsersRound size={14} /> Friends</> : friendRequestOutgoing ? 'Cancel request' : <><UserPlus size={14} /> {friendRequestClosed ? 'Requests closed' : 'Add friend'}</>}
                  </Button>
                )}
                <div className="social-more-wrap">
                  <Button aria-expanded={menuOpen} aria-haspopup="menu" aria-label="More profile actions" onClick={() => setMenuOpen((value) => !value)} size="icon" title="More profile actions" variant="outline">
                    <MoreHorizontal size={17} />
                  </Button>
                  {menuOpen && (
                    <div className="social-more-menu" role="menu">
                      <button onClick={copyProfileLink} role="menuitem" type="button"><Share2 size={14} /> Share profile</button>
                      <button onClick={() => { setReportOpen(true); setMenuOpen(false) }} role="menuitem" type="button"><ShieldAlert size={14} /> Report profile</button>
                      <button onClick={() => { setBlockOpen(true); setMenuOpen(false) }} role="menuitem" type="button"><X size={14} /> Block player</button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
          {actionError && <p className="social-profile-action-error" role="alert">{actionError}</p>}
        </div>
        <div className="social-profile-counts">
          <ProfileStatButton label="Followers" onClick={() => relationList('followers')} value={stats.followers} />
          <ProfileStatButton label="Following" onClick={() => relationList('following')} value={stats.following} />
          <ProfileStatButton disabled={!privacy.showFriendsList && !isOwner} label="Friends" onClick={() => relationList('friends')} value={stats.friends} />
          <ProfileStatButton
            disabled={!privacy.showVideos && !isOwner}
            label="Videos"
            onClick={() => setTab('videos')}
            value={profile.stats.publishedVideos}
          />
          {privacy.showVideos || isOwner
            ? <div className="social-profile-likes"><Heart size={14} /><strong>{formatSocialCount(profile.stats.totalLikes)}</strong><span>Total likes · sample</span></div>
            : <span className="social-profile-likes"><LockKeyhole size={13} /> Video stats hidden</span>}
        </div>
      </header>

      <nav aria-label="Player profile sections" className="social-profile-tabs" role="tablist">
        {tabList.map(({ id, label, icon: Icon, future }) => (
          <button
            aria-controls={`social-tab-${id}`}
            aria-selected={tab === id}
            className={tab === id ? 'social-profile-tab-active' : ''}
            id={`social-tab-button-${id}`}
            key={id}
            onClick={() => setTab(id)}
            role="tab"
            type="button"
          >
            <Icon size={14} />
            <span>{label}</span>
            {future && <small>SOON</small>}
          </button>
        ))}
      </nav>

      <section aria-labelledby={`social-tab-button-${tab}`} className="social-profile-tab-panel" id={`social-tab-${tab}`} role="tabpanel">
        {tab === 'overview' && <OverviewTab isOwner={isOwner} onSelectTab={setTab} privacy={privacy} profile={profile} />}
        {tab === 'activity' && (!isOwner && !privacy.showActivity
          ? <PrivateInformation label="Recent activity is hidden" />
          : <div className="social-tab-content"><ActivityList profile={profile} /></div>)}
        {tab === 'minecraft' && <MinecraftTab isOwner={isOwner} localMinecraftProfiles={playerProfiles} privacy={privacy} profile={profile} />}
        {tab === 'inventory' && <InventoryTab isOwner={isOwner} privacy={privacy} profile={profile} />}
        {tab === 'achievements' && <AchievementsTab isOwner={isOwner} privacy={privacy} profile={profile} />}
        {tab === 'videos' && (!isOwner && !privacy.showVideos
          ? <PrivateInformation label="Videos are hidden" />
          : <VideosTab profile={profile} />)}
        {tab === 'servers' && (!isOwner && !privacy.showServers
          ? <PrivateInformation label="Linked servers are hidden" />
          : <ServersTab profile={profile} />)}
        {tab === 'esports' && <EsportsTab profile={profile} />}
      </section>

      <p className="social-disclaimer">VLYO is an independent third-party project. Profile details, presence, player statistics, achievements, cosmetics, servers, videos, and competitive history in this preview are demo data—not verified game, purchase, or social-service records.</p>

      <SocialListDialog
        description={`Sample ${openedList ?? ''} for @${profile.username}.`}
        emptyMessage={`No demo ${openedList ?? 'connections'} to show yet.`}
        onOpenChange={(open) => {
          if (!open) setOpenedList(null)
        }}
        open={Boolean(openedList)}
        privacyByAccount={privacyByAccount}
        profiles={listProfiles}
        title={`${openedList ? openedList[0].toUpperCase() + openedList.slice(1) : 'Connections'} · @${profile.username}`}
      />
      {reportOpen && (
        <SocialReportDialog
          onOpenChange={setReportOpen}
          onReport={(category: SocialReportRecord['category']) => reportProfile(profile.accountId, category)}
          open={reportOpen}
          profile={profile}
        />
      )}
      {blockOpen && (
        <SocialBlockDialog
          onBlock={() => {
            blockProfile(profile.accountId)
            navigate('/players')
          }}
          onOpenChange={setBlockOpen}
          open={blockOpen}
          profile={profile}
        />
      )}
      {messageOpen && <SocialMessageDialog onOpenChange={setMessageOpen} open={messageOpen} profile={profile} />}
      {removeFriendOpen && (
        <SocialRemoveFriendDialog
          onOpenChange={setRemoveFriendOpen}
          onRemove={() => removeFriend(profile.accountId)}
          open={removeFriendOpen}
          profile={profile}
        />
      )}
    </div>
  )
}
