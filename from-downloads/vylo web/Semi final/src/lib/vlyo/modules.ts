// The 30 VLYO admin modules. Drives the sidebar, global search, permissions matrix and tests.
import type { LucideIcon } from "lucide-react";
import {
  Activity, Ban, BarChart3, Crown, CreditCard, FileBarChart, FileText, Flag, HelpCircle, LayoutDashboard, LifeBuoy, Map, MessagesSquare, Monitor,
  Newspaper, PackageOpen, Palette, PanelsTopLeft, Receipt, ScrollText, Server, Settings, ShieldAlert, ShieldCheck, ShoppingBag, Smartphone, Sparkles, Trophy, UserCog, Users,
} from "lucide-react";

export type ModuleGroup = "Overview" | "Community" | "Products" | "Ecosystem" | "Business" | "Website" | "Administration" | "System";
export interface AdminModule { key: string; title: string; group: ModuleGroup; path: AdminPath; icon: LucideIcon; description: string; keywords: string }

export type AdminPath =
  | "/admin" | "/admin/analytics" | "/admin/reports" | "/admin/users" | "/admin/moderation" | "/admin/bans" | "/admin/support"
  | "/admin/client-launcher" | "/admin/releases" | "/admin/features" | "/admin/devices" | "/admin/servers" | "/admin/esports" | "/admin/tournaments"
  | "/admin/social" | "/admin/cosmetics" | "/admin/memberships" | "/admin/orders" | "/admin/payments" | "/admin/store" | "/admin/website"
  | "/admin/pages" | "/admin/news" | "/admin/changelog" | "/admin/faq" | "/admin/admins" | "/admin/roles" | "/admin/audit" | "/admin/status" | "/admin/settings";

export const MODULES: AdminModule[] = [
  { key: "dashboard", title: "Dashboard", group: "Overview", path: "/admin", icon: LayoutDashboard, description: "Ecosystem overview, key numbers and quick actions.", keywords: "home overview kpi" },
  { key: "analytics", title: "Analytics", group: "Overview", path: "/admin/analytics", icon: BarChart3, description: "Growth, engagement, retention and revenue analytics.", keywords: "dau mau retention charts" },
  { key: "reports", title: "Reports", group: "Overview", path: "/admin/reports", icon: FileBarChart, description: "Generate and export ecosystem reports.", keywords: "csv export report" },
  { key: "users", title: "Users", group: "Community", path: "/admin/users", icon: Users, description: "VLYO IDs, profiles, memberships and account actions.", keywords: "players accounts vlyo id" },
  { key: "moderation", title: "Moderation", group: "Community", path: "/admin/moderation", icon: ShieldAlert, description: "Reports, warnings, mutes and the moderation queue.", keywords: "reports warnings mutes queue" },
  { key: "bans", title: "Bans & appeals", group: "Community", path: "/admin/bans", icon: Ban, description: "Active bans, ban history, appeals and unbans.", keywords: "ban appeal unban" },
  { key: "support", title: "Support", group: "Community", path: "/admin/support", icon: LifeBuoy, description: "Tickets, assignment, conversations and resolution.", keywords: "tickets help inbox" },
  { key: "client", title: "Client & launcher", group: "Products", path: "/admin/client-launcher", icon: Monitor, description: "VLYO editions, Windows and Android launchers.", keywords: "lite studio private launcher android windows" },
  { key: "releases", title: "Releases & downloads", group: "Products", path: "/admin/releases", icon: PackageOpen, description: "Builds, release notes, checksums and download stats.", keywords: "version build download sha256" },
  { key: "features", title: "Features", group: "Products", path: "/admin/features", icon: Sparkles, description: "Feature catalogue and edition access.", keywords: "feature flags access" },
  { key: "devices", title: "Devices", group: "Products", path: "/admin/devices", icon: Smartphone, description: "Registered devices and sessions.", keywords: "device sessions hardware" },
  { key: "servers", title: "Servers", group: "Ecosystem", path: "/admin/servers", icon: Server, description: "Server directory, status and resource monitoring.", keywords: "smp minecraft servers cpu ram" },
  { key: "esports", title: "Esports", group: "Ecosystem", path: "/admin/esports", icon: Trophy, description: "Competitive modes, rankings and results.", keywords: "bedwars skywars pvp uhc ranked" },
  { key: "tournaments", title: "Tournaments", group: "Ecosystem", path: "/admin/tournaments", icon: Flag, description: "Schedules, registrations, brackets and prizes.", keywords: "cup bracket teams" },
  { key: "social", title: "Social & communities", group: "Ecosystem", path: "/admin/social", icon: MessagesSquare, description: "Communities, groups and social moderation.", keywords: "friends groups community" },
  { key: "cosmetics", title: "Cosmetics & identity", group: "Ecosystem", path: "/admin/cosmetics", icon: Palette, description: "Capes, emotes, badges and VLYO ELITE identity.", keywords: "cape emote badge elite name colour" },
  { key: "memberships", title: "Memberships", group: "Business", path: "/admin/memberships", icon: Crown, description: "Editions, pricing and subscriptions.", keywords: "subscription plan private plus" },
  { key: "orders", title: "Orders", group: "Business", path: "/admin/orders", icon: Receipt, description: "All store orders and order history.", keywords: "purchase order" },
  { key: "payments", title: "Payments", group: "Business", path: "/admin/payments", icon: CreditCard, description: "Transactions, refunds and revenue summaries.", keywords: "transaction refund razorpay" },
  { key: "store", title: "Store", group: "Business", path: "/admin/store", icon: ShoppingBag, description: "Products, bundles, cosmetics and coupons.", keywords: "product bundle coupon price" },
  { key: "homepage", title: "Homepage editor", group: "Website", path: "/admin/website", icon: PanelsTopLeft, description: "Hero, CTAs, sections and banners.", keywords: "hero landing website" },
  { key: "pages", title: "Pages", group: "Website", path: "/admin/pages", icon: FileText, description: "Website pages, URLs and SEO.", keywords: "page seo url" },
  { key: "news", title: "News & announcements", group: "Website", path: "/admin/news", icon: Newspaper, description: "Articles, announcements and drafts.", keywords: "blog article announcement" },
  { key: "changelog", title: "Changelog & roadmap", group: "Website", path: "/admin/changelog", icon: Map, description: "Version updates and development roadmap.", keywords: "roadmap changelog planned" },
  { key: "faq", title: "FAQ", group: "Website", path: "/admin/faq", icon: HelpCircle, description: "Frequently asked questions.", keywords: "questions help" },
  { key: "admins", title: "Admin management", group: "Administration", path: "/admin/admins", icon: UserCog, description: "Admin accounts, invitations and activity.", keywords: "staff team invite" },
  { key: "roles", title: "Roles & permissions", group: "Administration", path: "/admin/roles", icon: ShieldCheck, description: "Roles, module access and action permissions.", keywords: "rbac permission access" },
  { key: "audit", title: "Audit logs", group: "Administration", path: "/admin/audit", icon: ScrollText, description: "Every administrative change.", keywords: "history log trail" },
  { key: "status", title: "System status", group: "System", path: "/admin/status", icon: Activity, description: "Service health, alerts and maintenance.", keywords: "uptime incident maintenance" },
  { key: "settings", title: "Settings", group: "System", path: "/admin/settings", icon: Settings, description: "Branding, notifications, email and configuration.", keywords: "config preferences branding email" },
];

export const MODULE_GROUPS: ModuleGroup[] = ["Overview", "Community", "Products", "Ecosystem", "Business", "Website", "Administration", "System"];
export const moduleByKey = (key: string) => MODULES.find((m) => m.key === key);
export const moduleTitle = (key: string) => moduleByKey(key)?.title ?? key;
