export interface RoadmapStage {
  version: string
  title: string
  identity: string
  summary: string
  features: string[]
}

export const roadmapStages: RoadmapStage[] = [
  {
    version: 'V1',
    title: 'Foundation',
    identity: 'Play · Create',
    summary: 'Establish the Windows client, account foundation and membership system.',
    features: [
      'Windows Minecraft launcher',
      'Accounts and Microsoft sign-in interface',
      'Installations, versions, modloaders and settings',
      'Memberships: Lite / Studio free; Private ₹349/month; Private+ ₹799/month. First-15-day launch pricing: ₹199 / ₹399, then standard renewals.',
      'Website, shared API and admin preview',
    ],
  },
  {
    version: 'V2',
    title: 'Premium Services',
    identity: 'Customize · Connect',
    summary: 'Connect the launcher to hosting, cloud settings, Social and a visual-only cosmetics shop.',
    features: [
      'VLYO Servers hosting experience',
      'Separate Android launcher preview',
      'Cloud settings sync and restore',
      'Initial Social: profiles, friends and messages',
      'Shop, account inventory and cosmetic previews',
    ],
  },
  {
    version: 'V3',
    title: 'Community & Competition',
    identity: 'Play Together · Compete',
    summary: 'Build community and fair competitive experiences; begin Reels when its foundations are ready.',
    features: [
      'Public Global SMP, open without paid membership',
      'Esports tournaments, teams, rankings and appeals',
      'Expanded Social, groups and communities',
      'Reels V1–V2: basic video, discovery and server links',
    ],
  },
  {
    version: 'V4',
    title: 'Creator & Global Expansion',
    identity: 'Create · Expand',
    summary: 'Support approved creators and prepare international services with careful eligibility and moderation.',
    features: [
      'Creator Marketplace for approved digital products',
      'Hosting plans, regions and monitoring expansion',
      'Localization, regional pricing and partnerships',
      'Reels V3–V4: creator economy and monetization, only after payout safeguards',
    ],
  },
  {
    version: 'V5',
    title: 'Global Ecosystem',
    identity: 'Build Together',
    summary: 'Scale the connected platform, infrastructure and community internationally.',
    features: [
      'Global hosting, reliability and recovery',
      'Evolved Windows and Android clients',
      'International community, SMP and Esports',
      'Expanded Shop and Creator Marketplace',
      'Reels V5: live, advanced editing and global creator tools',
    ],
  },
]

export interface RoadmapFeature {
  id: string
  name: string
  version: string
  description: string
}

export const roadmapFeatures: RoadmapFeature[] = [
  {
    id: 'mods',
    name: 'Browse Mods',
    version: 'V1',
    description: 'Explore compatible mods and manage them alongside a selected Minecraft installation.',
  },
  {
    id: 'modpacks',
    name: 'Modpacks',
    version: 'V1',
    description: 'Discover, install and manage curated Minecraft modpacks and their profiles.',
  },
  {
    id: 'hud',
    name: 'HUD & Crosshair',
    version: 'V1',
    description: 'Customize a fair, visual-only HUD with FPS, CPS, keystrokes and crosshair controls.',
  },
  {
    id: 'servers',
    name: 'VLYO Servers',
    version: 'V2',
    description: 'A planned hosting dashboard for server status, console, players, backups and settings.',
  },
  {
    id: 'android',
    name: 'Android Launcher',
    version: 'V2',
    description: 'A separate mobile launcher experience for compatible devices, with touch-first controls.',
  },
  {
    id: 'social',
    name: 'VLYO Social',
    version: 'V2',
    description: 'Shared profiles, friends, presence and messaging, expanding into communities in V3.',
  },
  {
    id: 'shop',
    name: 'VLYO Shop & Inventory',
    version: 'V2',
    description: 'A planned visual-only cosmetics shop with account-linked ownership and inventory.',
  },
  {
    id: 'global-smp',
    name: 'Global SMP',
    version: 'V3',
    description: 'A public survival network designed to remain accessible without paid membership.',
  },
  {
    id: 'esports',
    name: 'VLYO Esports',
    version: 'V3',
    description: 'A planned tournament platform with equal competitive conditions across membership tiers.',
  },
  {
    id: 'reels',
    name: 'VLYO Reels',
    version: 'V3',
    description: 'Gaming video and server discovery, staged after account, Social and moderation foundations.',
  },
  {
    id: 'marketplace',
    name: 'Creator Marketplace',
    version: 'V4',
    description: 'A planned marketplace for approved creator products, with moderation and IP reporting.',
  },
]
