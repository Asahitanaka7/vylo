// VYLO ecosystem domain types.
// These describe the shape of every record the admin panel manages. The in-memory
// sample store (store.tsx) uses them today; a real backend should return the same shapes.

export type ISODate = string; // e.g. "2026-11-07T09:30:00.000Z" or "2026-11-07"

export type Edition = "Lite" | "Studio" | "Private" | "Private+";
export const EDITIONS: Edition[] = ["Lite", "Studio", "Private", "Private+"];

export type Platform = "Windows" | "Android";

// ───────────── Community ─────────────
export type UserStatus = "active" | "suspended" | "banned" | "pending";
export type UserRole = "player" | "creator" | "moderator" | "partner";
export interface VlyoUser {
  id: string; // VYLO ID e.g. VL-104213
  name: string;
  username: string;
  email: string;
  edition: Edition;
  role: UserRole;
  status: UserStatus;
  country: string;
  platform: Platform;
  joinedAt: ISODate;
  lastActiveAt: ISODate;
  minecraftName: string;
  minecraftUuid: string;
  minecraftLinked: boolean;
  downloads: number;
  playtimeHours: number;
  emailVerified: boolean;
  notes: string;
}

export type ModCaseType = "report" | "warning" | "mute";
export type ModCaseStatus = "open" | "in_review" | "resolved" | "dismissed";
export type Severity = "low" | "medium" | "high" | "critical";
export interface ModCase {
  id: string;
  type: ModCaseType;
  targetUserId: string;
  reporterUserId: string; // "" when created by staff / automod
  reason: string;
  content: string; // reported message / description
  source: "Chat" | "Server" | "Community" | "Profile" | "Esports match" | "Automod";
  severity: Severity;
  status: ModCaseStatus;
  moderatorId: string; // admin id, "" if unassigned
  durationHours: number; // for mutes
  createdAt: ISODate;
  resolvedAt: ISODate;
}

export type BanType = "temporary" | "permanent";
export type BanStatus = "active" | "expired" | "lifted";
export interface Ban {
  id: string;
  userId: string;
  type: BanType;
  reason: string;
  evidence: string;
  durationDays: number; // 0 when permanent
  issuedBy: string; // admin id
  startedAt: ISODate;
  expiresAt: ISODate; // "" when permanent
  status: BanStatus;
  liftedAt: ISODate;
  liftReason: string;
}

export type AppealStatus = "pending" | "approved" | "rejected";
export interface Appeal {
  id: string;
  banId: string;
  userId: string;
  message: string;
  submittedAt: ISODate;
  status: AppealStatus;
  reviewerId: string;
  decisionNote: string;
  decidedAt: ISODate;
}

export type TicketStatus = "open" | "pending" | "in_progress" | "resolved" | "closed";
export type TicketPriority = "low" | "medium" | "high" | "urgent";
export type TicketCategory = "Launcher" | "Client" | "Billing" | "Account" | "Store" | "Servers" | "Esports" | "Android";
export interface TicketMessage { id: string; from: "user" | "staff"; authorName: string; body: string; at: ISODate }
export interface TicketNote { id: string; authorId: string; body: string; at: ISODate }
export interface Ticket {
  id: string;
  subject: string;
  userId: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  assigneeId: string;
  createdAt: ISODate;
  updatedAt: ISODate;
  messages: TicketMessage[];
  notes: TicketNote[];
  resolution: string;
}

// ───────────── Products ─────────────
export type Availability = "available" | "beta" | "coming_soon" | "disabled";
export interface ClientProduct {
  id: string;
  name: string; // VYLO Lite, Windows launcher…
  kind: "client" | "launcher";
  platform: Platform;
  tagline: string;
  description: string;
  minEdition: Edition;
  mcVersions: string[];
  availability: Availability;
  latestVersion: string;
  autoUpdate: boolean;
  betaChannel: boolean;
  telemetry: boolean;
  maxDevices: number;
}

export type ReleaseChannel = "stable" | "beta";
export type ReleaseStatus = "published" | "draft" | "archived";
export interface Release {
  id: string;
  productId: string;
  version: string;
  platform: Platform;
  channel: ReleaseChannel;
  status: ReleaseStatus;
  notes: string;
  fileName: string;
  sizeMB: number;
  sha256: string;
  downloads: number;
  releasedAt: ISODate;
  mcVersions: string[];
}

export type FeatureStatus = "available" | "in_development" | "planned" | "coming_soon";
export type FeatureCategory = "Performance" | "HUD" | "Visuals" | "Creator tools" | "Identity" | "Social" | "Gameplay" | "Launcher";
export interface Feature {
  id: string;
  name: string;
  category: FeatureCategory;
  description: string;
  access: Record<Edition, boolean>;
  status: FeatureStatus;
  enabled: boolean;
  eta: string; // e.g. "Q1 2027"
}

export type DeviceStatus = "active" | "inactive" | "revoked" | "flagged";
export interface Device {
  id: string;
  deviceId: string;
  userId: string;
  name: string;
  os: string;
  platform: Platform;
  launcherVersion: string;
  registeredAt: ISODate;
  lastActiveAt: ISODate;
  sessions: number;
  ip: string;
  status: DeviceStatus;
}

// ───────────── Ecosystem ─────────────
export type ServerStatus = "online" | "offline" | "maintenance" | "degraded";
export type ServerType = "Official" | "Partner" | "Community" | "Esports";
export interface GameServer {
  id: string;
  name: string;
  address: string;
  type: ServerType;
  mode: string;
  region: string;
  status: ServerStatus;
  online: number;
  capacity: number;
  mcVersion: string;
  uptime: number; // %
  cpu: number; // %
  ram: number; // %
  tps: number;
  featured: boolean;
  description: string;
}

export interface EsportsMode {
  id: string;
  name: "BedWars" | "SkyWars" | "Sword PvP" | "Crystal PvP" | "UHC" | "Practice PvP";
  description: string;
  teamSize: string;
  ranked: boolean;
  enabled: boolean;
  players: number;
  matchesToday: number;
  avgQueueSec: number;
  rules: string;
}

export interface Ranking {
  id: string;
  userId: string;
  modeId: string;
  rating: number;
  wins: number;
  losses: number;
  kills: number;
  streak: number;
}

export interface MatchResult {
  id: string;
  modeId: string;
  winnerUserId: string;
  loserUserId: string;
  score: string;
  durationMin: number;
  playedAt: ISODate;
  serverId: string;
}

export interface Team {
  id: string;
  name: string;
  tag: string;
  captainId: string;
  memberIds: string[];
  region: string;
}

export type TournamentStatus = "draft" | "registration" | "upcoming" | "live" | "completed" | "cancelled";
export type RegistrationStatus = "pending" | "approved" | "rejected";
export interface TournamentRegistration { teamId: string; status: RegistrationStatus; registeredAt: ISODate }
export interface TournamentMatch {
  id: string;
  round: number; // 1 = first round
  teamA: string; // team id or ""
  teamB: string;
  scoreA: number;
  scoreB: number;
  status: "scheduled" | "live" | "completed";
  scheduledAt: ISODate;
}
export interface Dispute { id: string; matchId: string; teamId: string; reason: string; status: "open" | "upheld" | "rejected"; createdAt: ISODate }
export interface Tournament {
  id: string;
  name: string;
  modeId: string;
  format: "Single elimination" | "Double elimination" | "Round robin";
  status: TournamentStatus;
  startAt: ISODate;
  endAt: ISODate;
  registrationCloses: ISODate;
  maxTeams: number;
  teamSize: number;
  prizePool: number; // ₹
  prizes: string[]; // ["1st — ₹50,000", …]
  rules: string;
  registrations: TournamentRegistration[];
  matches: TournamentMatch[];
  disputes: Dispute[];
  winnerTeamId: string;
  serverId: string;
}

export type CommunityType = "Community" | "Group" | "Clan" | "Creator hub";
export interface Community {
  id: string;
  name: string;
  type: CommunityType;
  ownerId: string;
  memberIds: string[];
  members: number;
  visibility: "public" | "private" | "invite_only";
  status: "active" | "restricted" | "archived";
  description: string;
  createdAt: ISODate;
  reports: number;
  postsPerDay: number;
}

export interface SocialReport {
  id: string;
  communityId: string;
  reporterUserId: string;
  targetUserId: string;
  content: string;
  reason: string;
  status: "open" | "removed" | "dismissed";
  createdAt: ISODate;
}

export type CosmeticType = "Cape" | "Emote" | "Badge" | "Name colour" | "Wings" | "Aura";
export type Rarity = "common" | "rare" | "epic" | "legendary" | "elite";
export interface Cosmetic {
  id: string;
  name: string;
  type: CosmeticType;
  rarity: Rarity;
  minEdition: Edition;
  availability: "available" | "limited" | "retired" | "coming_soon";
  featured: boolean;
  price: number; // 0 = included with edition
  owners: number;
  hue: number; // preview colour (oklch hue)
  description: string;
}

// ───────────── Business ─────────────
export type SubscriptionStatus = "active" | "expired" | "cancelled" | "trial" | "past_due";
export type SubscriptionEvent = "new" | "renewal" | "upgrade" | "downgrade" | "cancellation" | "expiry";
export interface Subscription {
  id: string;
  userId: string;
  edition: Edition;
  price: number; // ₹ per month
  status: SubscriptionStatus;
  startedAt: ISODate;
  renewsAt: ISODate;
  autoRenew: boolean;
  history: { event: SubscriptionEvent; edition: Edition; at: ISODate }[];
}

export interface MembershipPlan {
  id: string;
  edition: Edition;
  price: number; // ₹/month, 0 = free
  tagline: string;
  benefits: string[];
  highlight: boolean;
  active: boolean;
}

export type OrderStatus = "paid" | "pending" | "failed" | "refunded" | "cancelled";
export type PaymentMethod = "UPI" | "Card" | "Net banking" | "Wallet" | "PayPal";
export interface OrderItem { productId: string; name: string; qty: number; price: number }
export interface Order {
  id: string;
  userId: string;
  items: OrderItem[];
  amount: number;
  method: PaymentMethod;
  status: OrderStatus;
  createdAt: ISODate;
  history: { status: OrderStatus; at: ISODate; note: string }[];
}

export type PaymentStatus = "success" | "failed" | "pending" | "refunded";
export interface Payment {
  id: string;
  orderId: string;
  userId: string;
  amount: number;
  provider: "Razorpay" | "Stripe" | "PayPal" | "PhonePe";
  method: PaymentMethod;
  status: PaymentStatus;
  reference: string;
  createdAt: ISODate;
  failureReason: string;
}

export type StoreCategory = "Membership" | "Cosmetic" | "Bundle";
export interface StoreProduct {
  id: string;
  name: string;
  category: StoreCategory;
  description: string;
  price: number;
  compareAt: number; // 0 when not discounted
  image: string; // data/object URL or "" (gradient preview fallback)
  hue: number;
  availability: "available" | "hidden" | "sold_out" | "scheduled";
  featured: boolean;
  stock: number; // -1 = unlimited
  sales: number;
  includes: string[]; // bundle contents / cosmetics
  createdAt: ISODate;
}

export interface Coupon {
  id: string;
  code: string;
  kind: "percent" | "flat";
  value: number;
  uses: number;
  limit: number; // 0 = unlimited
  expiresAt: ISODate;
  active: boolean;
}

// ───────────── Website ─────────────
export interface SitePage {
  id: string;
  title: string;
  slug: string;
  description: string;
  content: string;
  visibility: "public" | "unlisted" | "members";
  status: "published" | "draft";
  seoTitle: string;
  seoDescription: string;
  updatedAt: ISODate;
  authorId: string;
}

export type NewsCategory = "Announcement" | "Update" | "Esports" | "Community" | "Store";
export interface NewsPost {
  id: string;
  title: string;
  excerpt: string;
  body: string;
  category: NewsCategory;
  image: string;
  hue: number;
  status: "published" | "draft" | "scheduled";
  featured: boolean;
  publishAt: ISODate;
  authorId: string;
  views: number;
}

export interface ChangelogEntry {
  id: string;
  product: "Client" | "Launcher";
  platform: Platform;
  version: string;
  title: string;
  features: string[];
  fixes: string[];
  releasedAt: ISODate;
  published: boolean;
}

export type RoadmapStatus = "available" | "in_development" | "planned" | "coming_soon";
export interface RoadmapItem {
  id: string;
  title: string;
  description: string;
  status: RoadmapStatus;
  area: "Client" | "Launcher" | "Android" | "Esports" | "Social" | "Store";
  eta: string;
  votes: number;
  order: number;
}

export interface Faq {
  id: string;
  question: string;
  answer: string;
  category: "General" | "Launcher" | "Memberships" | "Account" | "Servers" | "Esports";
  order: number;
  published: boolean;
}

export interface HomepageSection { id: string; name: string; visible: boolean }
export interface HomepageConfig {
  headline: string;
  description: string;
  backgroundImage: string;
  liveWallpaperEnabled?: boolean;
  liveWallpaperVideoUrl?: string;
  primaryCta: { label: string; href: string };
  secondaryCta: { label: string; href: string };
  ecosystemCards: { id: string; title: string; text: string; visible: boolean }[];
  featuredProductIds: string[];
  banners: { id: string; text: string; href: string; active: boolean; tone: "brand" | "info" | "warning" }[];
  newsCount: number;
  sections: HomepageSection[];
}

// ───────────── Administration ─────────────
export interface AdminAccount {
  id: string;
  name: string;
  email: string;
  roleId: string;
  status: "active" | "suspended";
  twoFactor: boolean;
  lastActiveAt: ISODate;
  createdAt: ISODate;
  title: string;
}

export interface AdminInvite {
  id: string;
  email: string;
  roleId: string;
  invitedBy: string;
  sentAt: ISODate;
  status: "pending" | "accepted" | "revoked" | "expired";
}

export type PermissionAction = "view" | "create" | "edit" | "delete";
export const PERMISSION_ACTIONS: PermissionAction[] = ["view", "create", "edit", "delete"];
export interface Role {
  id: string;
  name: string;
  description: string;
  system: boolean; // built-in roles can't be deleted
  color: number; // hue
  permissions: Record<string, PermissionAction[]>; // module key -> allowed actions
}

export interface AuditLog {
  id: string;
  adminId: string; // "system" for automated
  action: "create" | "update" | "delete" | "status" | "login" | "export" | "publish";
  module: string; // module key
  recordId: string;
  recordLabel: string;
  summary: string;
  before: string; // JSON-ish snapshot
  after: string;
  at: ISODate;
  ip: string;
}

// ───────────── System ─────────────
export type ServiceState = "operational" | "degraded" | "outage" | "maintenance";
export interface ServiceHealth {
  id: string;
  name: string;
  group: "Website" | "Platform" | "Delivery" | "Game";
  state: ServiceState;
  uptime: number;
  latencyMs: number;
  checkedAt: ISODate;
  region: string;
}

export interface SystemAlert {
  id: string;
  title: string;
  serviceId: string;
  level: "info" | "warning" | "critical";
  status: "open" | "acknowledged" | "resolved";
  createdAt: ISODate;
  message: string;
}

export interface MaintenanceWindow {
  id: string;
  title: string;
  serviceIds: string[];
  startAt: ISODate;
  endAt: ISODate;
  status: "scheduled" | "in_progress" | "completed" | "cancelled";
  notes: string;
}

export interface SavedReport {
  id: string;
  name: string;
  type: "Users" | "Revenue" | "Downloads" | "Memberships" | "Servers" | "Esports";
  from: ISODate;
  to: ISODate;
  createdAt: ISODate;
  createdBy: string;
  rows: number;
  schedule: "none" | "daily" | "weekly" | "monthly";
}

export interface EmailTemplate { id: string; name: string; subject: string; body: string; enabled: boolean }

export interface Settings {
  siteName: string;
  supportEmail: string;
  timezone: string;
  currency: "INR";
  language: string;
  logoUrl: string;
  accentHue: number;
  theme: "dark" | "midnight";
  compactTables: boolean;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  registrationsOpen: boolean;
  requireEmailVerification: boolean;
  notifications: { newTicket: boolean; failedPayment: boolean; serverDown: boolean; newAppeal: boolean; weeklyDigest: boolean };
  emailTemplates: EmailTemplate[];
  launcher: { forceUpdateBelow: string; telemetry: boolean; crashReports: boolean; cdnRegion: string };
  sessionTimeoutMin: number;
}

export interface AdminNotification {
  id: string;
  title: string;
  body: string;
  module: string;
  at: ISODate;
  read: boolean;
}

export interface DailyMetric {
  date: ISODate; // yyyy-mm-dd
  signups: number;
  dau: number;
  downloadsWindows: number;
  downloadsAndroid: number;
  revenue: number;
  activePlayers: number;
  matches: number;
}
