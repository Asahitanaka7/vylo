// Deterministic sample data for the VYLO ecosystem.
// Every dataset references the same users, products, servers and teams so pages stay consistent.
// Generation is seeded, so server and browser render identical data (no hydration mismatches).
import type * as T from "./types";
import { EDITIONS } from "./types";

export const NOW = new Date("2026-11-07T09:30:00.000Z").getTime();
const DAY = 86_400_000;
const HOUR = 3_600_000;
export const iso = (ms: number) => new Date(ms).toISOString();
export const daysAgo = (d: number, h = 0) => iso(NOW - d * DAY - h * HOUR);
export const daysAhead = (d: number, h = 0) => iso(NOW + d * DAY + h * HOUR);

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const r = rng(20261107);
const int = (min: number, max: number) => Math.floor(r() * (max - min + 1)) + min;
const pick = <V,>(list: readonly V[]): V => list[Math.floor(r() * list.length)] as V;
const chance = (p: number) => r() < p;
const hex = (len: number) => Array.from({ length: len }, () => "0123456789abcdef"[int(0, 15)]).join("");
const uuid = () => `${hex(8)}-${hex(4)}-4${hex(3)}-a${hex(3)}-${hex(12)}`;
const weighted = <V,>(pairs: [V, number][]): V => {
  const total = pairs.reduce((s, [, w]) => s + w, 0);
  let x = r() * total;
  for (const [v, w] of pairs) { x -= w; if (x <= 0) return v; }
  return pairs[0]![0];
};

// ───────────── Admins & roles ─────────────
const ALL_MODULES = [
  "dashboard","analytics","reports","users","moderation","bans","support","client","releases","features","devices",
  "servers","esports","tournaments","social","cosmetics","memberships","orders","payments","store",
  "homepage","pages","news","changelog","faq","admins","roles","audit","status","settings",
];
const full = (mods: string[]): Record<string, T.PermissionAction[]> => Object.fromEntries(mods.map((m) => [m, ["view", "create", "edit", "delete"] as T.PermissionAction[]]));
const viewOnly = (mods: string[]): Record<string, T.PermissionAction[]> => Object.fromEntries(mods.map((m) => [m, ["view"] as T.PermissionAction[]]));

export const roles: T.Role[] = [
  { id: "role-super", name: "Super Admin", description: "Unrestricted access to every module and system setting.", system: true, color: 5, permissions: full(ALL_MODULES) },
  { id: "role-admin", name: "Admin", description: "Manages the ecosystem except roles and system settings.", system: true, color: 330, permissions: { ...full(ALL_MODULES.filter((m) => !["roles", "settings"].includes(m))), ...viewOnly(["roles", "settings"]) } },
  { id: "role-mod", name: "Moderator", description: "Community safety: reports, warnings, mutes, bans and appeals.", system: true, color: 275, permissions: { ...viewOnly(["dashboard", "users", "social", "servers", "tournaments"]), moderation: ["view", "create", "edit"], bans: ["view", "create", "edit"], support: ["view", "edit"] } },
  { id: "role-support", name: "Support", description: "Customer conversations, orders and account help.", system: true, color: 235, permissions: { ...viewOnly(["dashboard", "users", "orders", "payments", "memberships", "devices", "faq"]), support: ["view", "create", "edit"] } },
  { id: "role-finance", name: "Finance", description: "Revenue, orders, payments, refunds and reports.", system: true, color: 85, permissions: { ...viewOnly(["dashboard", "analytics", "users", "store"]), reports: ["view", "create"], orders: ["view", "edit"], payments: ["view", "edit"], memberships: ["view", "edit"] } },
  { id: "role-content", name: "Content Editor", description: "Custom role for website content, news, changelog and FAQ.", system: false, color: 155, permissions: { ...viewOnly(["dashboard"]), ...full(["homepage", "pages", "news", "changelog", "faq"]) } },
];

export const admins: T.AdminAccount[] = [
  { id: "adm-1", name: "Gaffar Hussain", email: "gaffar@vylo.gg", roleId: "role-super", status: "active", twoFactor: true, lastActiveAt: daysAgo(0), createdAt: daysAgo(420), title: "Founder" },
  { id: "adm-2", name: "Arjun Sharma", email: "arjun@vylo.gg", roleId: "role-admin", status: "active", twoFactor: true, lastActiveAt: daysAgo(0, 1), createdAt: daysAgo(380), title: "Platform lead" },
  { id: "adm-3", name: "Riya Mehta", email: "riya@vylo.gg", roleId: "role-mod", status: "active", twoFactor: true, lastActiveAt: daysAgo(0, 2), createdAt: daysAgo(300), title: "Head moderator" },
  { id: "adm-4", name: "Kabir Singh", email: "kabir@vylo.gg", roleId: "role-mod", status: "active", twoFactor: false, lastActiveAt: daysAgo(1, 3), createdAt: daysAgo(210), title: "Moderator" },
  { id: "adm-5", name: "Luna Ito", email: "luna@vylo.gg", roleId: "role-support", status: "active", twoFactor: true, lastActiveAt: daysAgo(0, 4), createdAt: daysAgo(260), title: "Support lead" },
  { id: "adm-6", name: "Dev Patel", email: "dev@vylo.gg", roleId: "role-support", status: "active", twoFactor: false, lastActiveAt: daysAgo(2), createdAt: daysAgo(120), title: "Support agent" },
  { id: "adm-7", name: "Meera Nair", email: "meera@vylo.gg", roleId: "role-finance", status: "active", twoFactor: true, lastActiveAt: daysAgo(1), createdAt: daysAgo(190), title: "Finance manager" },
  { id: "adm-8", name: "Theo Silva", email: "theo@vylo.gg", roleId: "role-content", status: "active", twoFactor: true, lastActiveAt: daysAgo(0, 6), createdAt: daysAgo(150), title: "Content editor" },
  { id: "adm-9", name: "Omar Khan", email: "omar@vylo.gg", roleId: "role-mod", status: "suspended", twoFactor: false, lastActiveAt: daysAgo(34), createdAt: daysAgo(240), title: "Moderator" },
];
export const CURRENT_ADMIN_ID = "adm-1";

export const invites: T.AdminInvite[] = [
  { id: "inv-1", email: "nora@vylo.gg", roleId: "role-support", invitedBy: "adm-1", sentAt: daysAgo(1), status: "pending" },
  { id: "inv-2", email: "yuki@vylo.gg", roleId: "role-content", invitedBy: "adm-2", sentAt: daysAgo(3), status: "pending" },
  { id: "inv-3", email: "ethan@vylo.gg", roleId: "role-mod", invitedBy: "adm-3", sentAt: daysAgo(12), status: "expired" },
  { id: "inv-4", email: "sana@vylo.gg", roleId: "role-finance", invitedBy: "adm-1", sentAt: daysAgo(20), status: "accepted" },
];

// ───────────── Users ─────────────
const FIRST = ["Aarav","Maya","Leo","Zara","Kian","Isha","Noah","Riya","Ethan","Sana","Arjun","Luna","Omar","Ava","Dev","Mila","Kabir","Nora","Yuki","Theo","Vihaan","Anaya","Rohan","Diya","Lucas","Emma","Aditya","Sara","Hiro","Priya","Mateo","Chloe","Ishaan","Neha","Felix","Tara","Reyansh","Aisha","Kai","Ira"];
const LAST = ["Sharma","Patel","Kim","Silva","Novak","Khan","Reyes","Mehta","Chen","Ito","Gupta","Rao","Costa","Müller","Singh","Iyer","Tanaka","Das","Nair","Brown"];
const COUNTRIES = ["India","India","India","India","USA","Brazil","Germany","UK","Japan","Indonesia","Philippines","UAE"];
const MC_SUFFIX = ["_PvP","Builds","YT","_","x","MC","Craft","_GG","Plays","07"];

export const users: T.VlyoUser[] = Array.from({ length: 600 }, (_, i) => {
  const first = FIRST[i % FIRST.length]!;
  const last = LAST[(i * 7 + Math.floor(i / FIRST.length)) % LAST.length]!;
  const username = `${first.toLowerCase()}${pick(["", "_", "."])}${last.toLowerCase().replace("ü", "u")}${i > 39 ? i : ""}`;
  const joinedDays = Math.floor(Math.pow(r(), 1.4) * 360);
  const edition = weighted<T.Edition>([["Lite", 52], ["Studio", 28], ["Private", 14], ["Private+", 6]]);
  const status = weighted<T.UserStatus>([["active", 86], ["suspended", 4], ["banned", 5], ["pending", 5]]);
  const role = weighted<T.UserRole>([["player", 82], ["creator", 12], ["partner", 3], ["moderator", 3]]);
  const lastActive = status === "banned" ? int(3, 40) * 24 : Math.floor(Math.pow(r(), 2.2) * 24 * 20);
  return {
    id: `VL-${104200 + i}`,
    name: `${first} ${last}`,
    username,
    email: `${username.replace(".", "")}@${pick(["gmail.com", "gmail.com", "outlook.com", "yahoo.in", "proton.me"])}`,
    edition, role, status,
    country: pick(COUNTRIES),
    platform: chance(0.78) ? "Windows" : "Android",
    joinedAt: daysAgo(joinedDays, int(0, 23)),
    lastActiveAt: iso(NOW - lastActive * HOUR - int(0, 50) * 60_000),
    minecraftName: `${first}${pick(MC_SUFFIX)}${chance(0.4) ? int(1, 99) : ""}`,
    minecraftUuid: uuid(),
    minecraftLinked: chance(0.88),
    downloads: int(1, 24),
    playtimeHours: int(2, 900),
    emailVerified: status !== "pending",
    notes: "",
  };
});
// Pin a few memorable accounts used across the sample datasets.
Object.assign(users[0]!, { name: "Aarav Sharma", username: "aarav", email: "aarav@gmail.com", edition: "Private+", status: "active", role: "creator", minecraftName: "AaravPvP" });
Object.assign(users[1]!, { name: "Maya Patel", username: "maya.builds", email: "maya.patel@gmail.com", edition: "Private", status: "active", minecraftName: "MayaBuilds" });
Object.assign(users[2]!, { name: "Leo Kim", username: "leokim", email: "leo.kim@outlook.com", edition: "Studio", status: "active", minecraftName: "Leo_GG" });
Object.assign(users[6]!, { name: "Noah Reyes", username: "xx_fly_xx", status: "banned", minecraftName: "xX_fly_Xx" });

const uid = (i: number) => users[i % users.length]!.id;
const randomUser = () => pick(users).id;
const activeUsers = users.filter((u) => u.status === "active");

// ───────────── Memberships ─────────────
export const plans: T.MembershipPlan[] = [
  { id: "plan-lite", edition: "Lite", price: 0, tagline: "For players", highlight: false, active: true, benefits: ["VYLO launcher access", "Microsoft sign-in", "Versions & profiles", "Mods & modpacks", "Basic HUD & overlays", "Global SMP access"] },
  { id: "plan-studio", edition: "Studio", price: 0, tagline: "For creators", highlight: false, active: true, benefits: ["Everything in Lite", "Advanced HUD editor", "Custom themes", "Visual effects", "Creator presets & tools"] },
  { id: "plan-private", edition: "Private", price: 349, tagline: "For enthusiasts", highlight: true, active: true, benefits: ["Everything in Studio", "VYLO Private for Windows", "Premium HUD & themes", "Priority support", "Android launcher access"] },
  { id: "plan-privateplus", edition: "Private+", price: 799, tagline: "For the elite", highlight: false, active: true, benefits: ["Everything in Private", "Animated VYLO ELITE identity", "Special name colours", "Exclusive badges & capes", "Early access builds"] },
];
export const editionPrice = (e: T.Edition) => plans.find((p) => p.edition === e)?.price ?? 0;

export const subscriptions: T.Subscription[] = users.map((u, i) => {
  const paid = u.edition === "Private" || u.edition === "Private+";
  const started = Math.min(Math.floor((NOW - new Date(u.joinedAt).getTime()) / DAY), int(5, 300));
  let status: T.SubscriptionStatus = "active";
  if (paid) status = weighted<T.SubscriptionStatus>([["active", 78], ["expired", 8], ["cancelled", 8], ["past_due", 3], ["trial", 3]]);
  const history: T.Subscription["history"] = [{ event: "new", edition: paid && chance(0.5) ? "Studio" : u.edition, at: daysAgo(started) }];
  if (paid && history[0]!.edition !== u.edition) history.push({ event: "upgrade", edition: u.edition, at: daysAgo(Math.max(1, started - int(5, 40))) });
  if (paid) for (let m = 30; m < started; m += 30) history.push({ event: "renewal", edition: u.edition, at: daysAgo(started - m) });
  if (status === "cancelled") history.push({ event: "cancellation", edition: u.edition, at: daysAgo(int(1, 20)) });
  if (status === "expired") history.push({ event: "expiry", edition: u.edition, at: daysAgo(int(1, 25)) });
  if (!paid && chance(0.05)) history.push({ event: "downgrade", edition: u.edition, at: daysAgo(int(2, 60)) });
  return {
    id: `SUB-${50100 + i}`,
    userId: u.id,
    edition: u.edition,
    price: editionPrice(u.edition),
    status,
    startedAt: daysAgo(started),
    renewsAt: paid ? (status === "active" || status === "trial" || status === "past_due" ? daysAhead(int(1, 29)) : daysAgo(int(1, 20))) : "",
    autoRenew: paid && status === "active" ? chance(0.85) : false,
    history: history.sort((a, b) => a.at.localeCompare(b.at)),
  };
});

// ───────────── Cosmetics & store ─────────────
const COSMETIC_DEFS: [string, T.CosmeticType, T.Rarity, T.Edition, number][] = [
  ["Aurora Wings Cape", "Cape", "legendary", "Private", 149], ["Midnight Founder Cape", "Cape", "elite", "Private+", 0], ["Sakura Drift Cape", "Cape", "epic", "Studio", 99],
  ["Ember Trail Cape", "Cape", "rare", "Lite", 59], ["Glacier Cape", "Cape", "rare", "Lite", 59], ["Neon Grid Cape", "Cape", "epic", "Studio", 89],
  ["Victory Dance", "Emote", "rare", "Lite", 49], ["Butterfly Spin", "Emote", "epic", "Studio", 79], ["GG Salute", "Emote", "common", "Lite", 0],
  ["Crystal Clap", "Emote", "rare", "Lite", 49], ["Elite Bow", "Emote", "elite", "Private+", 0],
  ["Founder Badge", "Badge", "legendary", "Lite", 0], ["ELITE Animated Badge", "Badge", "elite", "Private+", 0], ["Tournament Champion", "Badge", "legendary", "Lite", 0],
  ["Creator Badge", "Badge", "epic", "Studio", 0], ["Bug Hunter", "Badge", "rare", "Lite", 0], ["Private Member", "Badge", "epic", "Private", 0],
  ["Sunset Gradient Name", "Name colour", "elite", "Private+", 0], ["Electric Blue Name", "Name colour", "epic", "Private", 0], ["Rose Gold Name", "Name colour", "elite", "Private+", 0],
  ["Mint Name", "Name colour", "rare", "Private", 0], ["Phoenix Wings", "Wings", "legendary", "Private", 199], ["Pixel Butterfly Wings", "Wings", "epic", "Studio", 129],
  ["Void Aura", "Aura", "legendary", "Private+", 0], ["Spark Aura", "Aura", "rare", "Lite", 69], ["Winter Frost Aura", "Aura", "epic", "Lite", 89],
];
export const cosmetics: T.Cosmetic[] = COSMETIC_DEFS.map(([name, type, rarity, minEdition, price], i) => ({
  id: `COS-${300 + i}`, name, type, rarity, minEdition, price,
  availability: i === 4 ? "retired" : i === 25 ? "limited" : i === 22 ? "coming_soon" : "available",
  featured: [0, 7, 12, 17, 21].includes(i),
  owners: int(120, 14000),
  hue: (i * 47) % 360,
  description: `${name} — ${rarity} ${type.toLowerCase()} for VYLO ${minEdition}${price ? "" : " members"}.`,
}));

export const storeProducts: T.StoreProduct[] = [
  { id: "SP-1", name: "VYLO Private — monthly", category: "Membership", description: "Premium private client, HUD themes and priority support.", price: 349, compareAt: 0, image: "", hue: 330, availability: "available", featured: true, stock: -1, sales: 0, includes: ["VYLO Private"], createdAt: daysAgo(300) },
  { id: "SP-2", name: "VYLO Private+ — monthly", category: "Membership", description: "Everything in Private plus the animated VYLO ELITE identity.", price: 799, compareAt: 0, image: "", hue: 5, availability: "available", featured: true, stock: -1, sales: 0, includes: ["VYLO Private+"], createdAt: daysAgo(300) },
  { id: "SP-3", name: "VYLO Private — yearly", category: "Membership", description: "Twelve months of Private at a lower price.", price: 3490, compareAt: 4188, image: "", hue: 300, availability: "available", featured: false, stock: -1, sales: 0, includes: ["VYLO Private"], createdAt: daysAgo(200) },
  ...cosmetics.filter((c) => c.price > 0).map((c, i): T.StoreProduct => ({
    id: `SP-${10 + i}`, name: c.name, category: "Cosmetic", description: c.description, price: c.price, compareAt: i % 4 === 0 ? c.price + 30 : 0, image: "", hue: c.hue,
    availability: c.availability === "retired" ? "hidden" : c.availability === "coming_soon" ? "scheduled" : "available", featured: c.featured, stock: c.availability === "limited" ? 250 : -1, sales: 0, includes: [c.id], createdAt: daysAgo(int(20, 260)),
  })),
  { id: "SP-40", name: "Founders Bundle", category: "Bundle", description: "Aurora Wings, Phoenix Wings and Victory Dance at a bundle price.", price: 299, compareAt: 397, image: "", hue: 40, availability: "available", featured: true, stock: 120, sales: 0, includes: ["COS-300", "COS-321", "COS-306"], createdAt: daysAgo(90) },
  { id: "SP-41", name: "Creator Starter Kit", category: "Bundle", description: "Sakura Drift cape, Butterfly Spin and Pixel Butterfly Wings.", price: 249, compareAt: 307, image: "", hue: 200, availability: "available", featured: false, stock: -1, sales: 0, includes: ["COS-302", "COS-307", "COS-322"], createdAt: daysAgo(60) },
  { id: "SP-42", name: "Winter Cup Pack", category: "Bundle", description: "Limited Winter Frost Aura and Crystal Clap for the Winter Cup season.", price: 119, compareAt: 138, image: "", hue: 220, availability: "scheduled", featured: false, stock: 500, sales: 0, includes: ["COS-325", "COS-309"], createdAt: daysAgo(5) },
];

export const coupons: T.Coupon[] = [
  { id: "CPN-1", code: "WINTER25", kind: "percent", value: 25, uses: 412, limit: 1000, expiresAt: daysAhead(54), active: true },
  { id: "CPN-2", code: "FOUNDER", kind: "flat", value: 100, uses: 88, limit: 120, expiresAt: daysAhead(23), active: true },
  { id: "CPN-3", code: "CREATOR10", kind: "percent", value: 10, uses: 1290, limit: 0, expiresAt: daysAhead(235), active: true },
  { id: "CPN-4", code: "DIWALI50", kind: "percent", value: 50, uses: 2000, limit: 2000, expiresAt: daysAgo(6), active: false },
];

// ───────────── Orders & payments ─────────────
const METHODS: T.PaymentMethod[] = ["UPI", "UPI", "UPI", "Card", "Card", "Net banking", "Wallet", "PayPal"];
const PROVIDER_FOR: Record<T.PaymentMethod, T.Payment["provider"]> = { UPI: "Razorpay", Card: "Stripe", "Net banking": "Razorpay", Wallet: "PhonePe", PayPal: "PayPal" };
export const orders: T.Order[] = [];
export const payments: T.Payment[] = [];
for (let i = 0; i < 900; i++) {
  const buyer = pick(activeUsers.length ? activeUsers : users);
  const product = weighted<T.StoreProduct>(storeProducts.map((p) => [p, p.category === "Membership" ? (p.price === 349 ? 30 : p.price === 799 ? 14 : 4) : p.category === "Bundle" ? 3 : 2]));
  const qty = product.category === "Cosmetic" && chance(0.1) ? 2 : 1;
  const amount = product.price * qty;
  const at = NOW - Math.floor(Math.pow(r(), 0.9) * 180) * DAY - int(0, 23) * HOUR;
  const status = weighted<T.OrderStatus>([["paid", 82], ["pending", 5], ["failed", 7], ["refunded", 4], ["cancelled", 2]]);
  const method = pick(METHODS);
  const id = `ORD-${80200 + i}`;
  const history: T.Order["history"] = [{ status: "pending", at: iso(at), note: "Checkout started" }];
  if (status !== "pending") history.push({ status: status === "refunded" ? "paid" : status, at: iso(at + 60_000), note: status === "failed" ? "Payment declined by provider" : status === "cancelled" ? "Cancelled by customer" : "Payment captured" });
  if (status === "refunded") history.push({ status: "refunded", at: iso(at + int(1, 5) * DAY), note: "Refund issued by support" });
  orders.push({ id, userId: buyer.id, items: [{ productId: product.id, name: product.name, qty, price: product.price }], amount, method, status, createdAt: iso(at), history });
  const pStatus: T.PaymentStatus = status === "paid" ? "success" : status === "refunded" ? "refunded" : status === "pending" ? "pending" : "failed";
  if (status !== "cancelled") payments.push({
    id: `PAY-${90400 + i}`, orderId: id, userId: buyer.id, amount, method, provider: PROVIDER_FOR[method], status: pStatus,
    reference: `${PROVIDER_FOR[method].slice(0, 3).toUpperCase()}_${hex(14).toUpperCase()}`, createdAt: iso(at + 45_000),
    failureReason: pStatus === "failed" ? pick(["Insufficient funds", "Bank declined", "UPI timeout", "3-D Secure failed"]) : "",
  });
}
orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
payments.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
for (const p of storeProducts) p.sales = orders.filter((o) => o.status === "paid" && o.items.some((it) => it.productId === p.id)).length * 37 + int(10, 400);

// ───────────── Products ─────────────
export const clientProducts: T.ClientProduct[] = [
  { id: "prd-lite", name: "VYLO Lite", kind: "client", platform: "Windows", tagline: "Fast, clean and free", description: "Lightweight performance client with essential HUD and overlays.", minEdition: "Lite", mcVersions: ["1.8.9", "1.20.1", "1.21.3"], availability: "available", latestVersion: "1.21.3-v7", autoUpdate: true, betaChannel: true, telemetry: true, maxDevices: 2 },
  { id: "prd-studio", name: "VYLO Studio", kind: "client", platform: "Windows", tagline: "Built for creators", description: "Advanced HUD editor, visual effects, themes and creator presets.", minEdition: "Studio", mcVersions: ["1.20.1", "1.21.3"], availability: "available", latestVersion: "1.21.3-v7", autoUpdate: true, betaChannel: true, telemetry: true, maxDevices: 3 },
  { id: "prd-private", name: "VYLO Private", kind: "client", platform: "Windows", tagline: "Premium private edition", description: "Private client build with premium HUD themes and priority support.", minEdition: "Private", mcVersions: ["1.8.9", "1.20.1", "1.21.3"], availability: "available", latestVersion: "1.21.3-p4", autoUpdate: true, betaChannel: false, telemetry: false, maxDevices: 3 },
  { id: "prd-privateplus", name: "VYLO Private+", kind: "client", platform: "Windows", tagline: "The ELITE experience", description: "Everything in Private with animated ELITE identity, name colours and early access.", minEdition: "Private+", mcVersions: ["1.8.9", "1.20.1", "1.21.3", "1.21.4"], availability: "available", latestVersion: "1.21.4-p1", autoUpdate: true, betaChannel: true, telemetry: false, maxDevices: 5 },
  { id: "prd-win-launcher", name: "Windows launcher", kind: "launcher", platform: "Windows", tagline: "One launcher for every edition", description: "Profiles, modpacks, Microsoft sign-in and automatic updates for Windows 10 and 11.", minEdition: "Lite", mcVersions: ["1.8.9", "1.12.2", "1.16.5", "1.20.1", "1.21.3", "1.21.4"], availability: "available", latestVersion: "2.4.0", autoUpdate: true, betaChannel: true, telemetry: true, maxDevices: 3 },
  { id: "prd-android-launcher", name: "Android launcher", kind: "launcher", platform: "Android", tagline: "VYLO in your pocket", description: "Touch controls, controller support and cloud profiles for Android 10+.", minEdition: "Private", mcVersions: ["1.20.1", "1.21.3"], availability: "beta", latestVersion: "0.9.2", autoUpdate: true, betaChannel: true, telemetry: true, maxDevices: 2 },
];

const sha = () => hex(64);
const REL: [string, string, T.Platform, T.ReleaseChannel, T.ReleaseStatus, number, number, string][] = [
  ["prd-win-launcher", "2.5.0-beta.2", "Windows", "beta", "published", 92, 1, "Cloud sync for launcher settings, faster modpack installs."],
  ["prd-win-launcher", "2.5.0-beta.1", "Windows", "beta", "archived", 91, 6, "First beta of cloud sync."],
  ["prd-win-launcher", "2.4.0", "Windows", "stable", "published", 86, 5, "New profile switcher, incremental updates and refreshed UI."],
  ["prd-win-launcher", "2.3.2", "Windows", "stable", "archived", 84, 54, "Security patch for Microsoft sign-in tokens."],
  ["prd-win-launcher", "2.3.0", "Windows", "stable", "archived", 83, 80, "Modpack browser and Java auto-detection."],
  ["prd-android-launcher", "0.9.2", "Android", "beta", "published", 64, 14, "Controller support and smaller install size."],
  ["prd-android-launcher", "0.9.1", "Android", "beta", "archived", 66, 40, "Touch layout editor."],
  ["prd-android-launcher", "1.0.0-rc.1", "Android", "beta", "draft", 63, 0, "Release candidate for Android 1.0."],
  ["prd-lite", "1.21.3-v7", "Windows", "stable", "published", 142, 10, "Performance mods refreshed and shader fixes."],
  ["prd-lite", "1.21.3-v6", "Windows", "stable", "archived", 141, 38, "FPS optimisations for low-end GPUs."],
  ["prd-studio", "1.21.3-v7", "Windows", "stable", "published", 168, 10, "HUD editor snapping, new creator presets."],
  ["prd-studio", "1.21.4-beta.1", "Windows", "beta", "published", 171, 2, "Experimental 1.21.4 support."],
  ["prd-private", "1.21.3-p4", "Windows", "stable", "published", 176, 8, "Premium theme pack and priority support widget."],
  ["prd-private", "1.21.3-p3", "Windows", "stable", "archived", 175, 36, "Private HUD theme fixes."],
  ["prd-privateplus", "1.21.4-p1", "Windows", "beta", "published", 181, 3, "Early access to 1.21.4 with animated ELITE identity."],
  ["prd-privateplus", "1.21.3-p4", "Windows", "stable", "published", 179, 8, "Exclusive name colours and ELITE badge refresh."],
];
export const releases: T.Release[] = REL.map(([productId, version, platform, channel, status, sizeMB, ago, notes], i) => ({
  id: `REL-${700 + i}`, productId, version, platform, channel, status, notes, sizeMB, sha256: sha(),
  fileName: `${productId.replace("prd-", "vylo-")}-${version}.${platform === "Android" ? "apk" : "exe"}`,
  downloads: status === "draft" ? 0 : Math.round((channel === "stable" ? 60000 : 9000) * (0.4 + r()) * (ago > 30 ? 2.4 : 1)),
  releasedAt: status === "draft" ? daysAhead(4) : daysAgo(ago),
  mcVersions: clientProducts.find((p) => p.id === productId)?.mcVersions.slice(-3) ?? [],
}));

const FEAT: [string, T.FeatureCategory, string, [boolean, boolean, boolean, boolean], T.FeatureStatus, string][] = [
  ["FPS Boost engine", "Performance", "Frame pacing and render optimisations for every edition.", [true, true, true, true], "available", ""],
  ["Smart chunk loading", "Performance", "Prioritises nearby chunks for smoother movement.", [true, true, true, true], "available", ""],
  ["Low-latency input", "Performance", "Reduces mouse and keyboard input delay.", [false, false, true, true], "available", ""],
  ["Basic HUD & overlays", "HUD", "Armour, potion, coordinates and FPS overlays.", [true, true, true, true], "available", ""],
  ["Advanced HUD editor", "HUD", "Drag-and-drop HUD layout with snapping and presets.", [false, true, true, true], "available", ""],
  ["Premium HUD themes", "HUD", "Exclusive glass, neon and minimal HUD themes.", [false, false, true, true], "available", ""],
  ["Custom crosshair", "HUD", "Shape, colour and dynamic crosshair options.", [true, true, true, true], "available", ""],
  ["Visual effects pack", "Visuals", "Motion blur, bloom and colour grading.", [false, true, true, true], "available", ""],
  ["Shader profiles", "Visuals", "Save and switch shader configurations per server.", [false, true, true, true], "available", ""],
  ["Custom themes", "Visuals", "Launcher and menu colour themes.", [false, true, true, true], "available", ""],
  ["Replay timeline", "Creator tools", "Record sessions and scrub through a timeline.", [false, true, true, true], "in_development", "Q1 2027"],
  ["Creator presets", "Creator tools", "Reusable visual profiles for content creators.", [false, true, true, true], "available", ""],
  ["Cinematic camera", "Creator tools", "Keyframed camera paths for trailers.", [false, false, true, true], "planned", "Q2 2027"],
  ["Animated ELITE identity", "Identity", "Animated name tag and ELITE profile effects.", [false, false, false, true], "available", ""],
  ["Special name colours", "Identity", "Gradient and animated name colours.", [false, false, false, true], "available", ""],
  ["Exclusive badges", "Identity", "Private and ELITE profile badges.", [false, false, true, true], "available", ""],
  ["Friends & party", "Social", "Friends list, party invites and presence.", [true, true, true, true], "available", ""],
  ["Voice rooms", "Social", "Low-latency voice for parties and teams.", [true, true, true, true], "coming_soon", "Dec 2026"],
  ["Community hubs", "Social", "Join communities from inside the client.", [true, true, true, true], "in_development", "Q1 2027"],
  ["Ranked queue", "Gameplay", "Competitive matchmaking for VYLO esports modes.", [true, true, true, true], "available", ""],
  ["Practice arenas", "Gameplay", "Private PvP practice with bots and drills.", [false, true, true, true], "coming_soon", "Jan 2027"],
  ["Cloud profiles", "Launcher", "Sync profiles and settings between devices.", [false, false, true, true], "in_development", "Dec 2026"],
  ["Modpack browser", "Launcher", "Browse and install curated modpacks.", [true, true, true, true], "available", ""],
  ["Android controller mapping", "Launcher", "Map gamepad buttons on Android.", [false, false, true, true], "available", ""],
  ["Offline mode", "Launcher", "Play single-player without network.", [true, true, true, true], "planned", "Q2 2027"],
];
export const features: T.Feature[] = FEAT.map(([name, category, description, a, status, eta], i) => ({
  id: `FEA-${100 + i}`, name, category, description, status, eta,
  access: { Lite: a[0], Studio: a[1], Private: a[2], "Private+": a[3] },
  enabled: status === "available" ? i !== 6 || true : false,
}));

const OS_WIN = ["Windows 11 23H2", "Windows 11 24H2", "Windows 10 22H2"];
const OS_AND = ["Android 15", "Android 14", "Android 13"];
const DEVICE_NAMES_WIN = ["Gaming PC", "Laptop", "Desktop", "ROG Strix", "Workstation"];
const DEVICE_NAMES_AND = ["Pixel 9", "Galaxy S24", "OnePlus 12", "Redmi Note 13", "iQOO Neo"];
export const devices: T.Device[] = [];
users.forEach((u, i) => {
  const count = u.edition === "Private+" ? int(1, 3) : int(1, 2);
  for (let d = 0; d < count; d++) {
    const platform: T.Platform = d === 0 ? u.platform : chance(0.6) ? "Android" : "Windows";
    const status = u.status === "banned" ? "revoked" : weighted<T.DeviceStatus>([["active", 74], ["inactive", 18], ["flagged", 3], ["revoked", 5]]);
    devices.push({
      id: `DEV-${devices.length + 1}`,
      deviceId: `${platform === "Windows" ? "WIN" : "AND"}-${hex(4).toUpperCase()}-${hex(4).toUpperCase()}`,
      userId: u.id,
      name: `${u.name.split(" ")[0]}'s ${platform === "Windows" ? pick(DEVICE_NAMES_WIN) : pick(DEVICE_NAMES_AND)}`,
      os: platform === "Windows" ? pick(OS_WIN) : pick(OS_AND),
      platform,
      launcherVersion: platform === "Windows" ? pick(["2.4.0", "2.4.0", "2.3.2", "2.5.0-beta.2"]) : pick(["0.9.2", "0.9.1"]),
      registeredAt: iso(new Date(u.joinedAt).getTime() + d * int(2, 30) * DAY),
      lastActiveAt: status === "active" ? u.lastActiveAt : daysAgo(int(8, 90)),
      sessions: int(3, 640),
      ip: `${pick([49, 103, 117, 152, 182])}.${int(1, 254)}.${int(1, 254)}.${int(1, 254)}`,
      status,
    });
  }
  void i;
});

// ───────────── Servers ─────────────
const SRV: [string, string, T.ServerType, string, string, T.ServerStatus, number, string][] = [
  ["Global SMP", "smp.vylo.gg", "Official", "Survival", "Asia (Mumbai)", "online", 3000, "1.21.3"],
  ["BedWars Arena", "bw.vylo.gg", "Esports", "BedWars", "Asia (Mumbai)", "online", 4000, "1.8.9"],
  ["SkyWars Islands", "sw.vylo.gg", "Esports", "SkyWars", "Asia (Singapore)", "online", 2000, "1.8.9"],
  ["Sword PvP Ranked", "pvp.vylo.gg", "Esports", "Sword PvP", "EU (Frankfurt)", "online", 1500, "1.8.9"],
  ["Crystal PvP", "crystal.vylo.gg", "Esports", "Crystal PvP", "Asia (Mumbai)", "degraded", 1200, "1.21.3"],
  ["UHC Weekly", "uhc.vylo.gg", "Esports", "UHC", "EU (London)", "online", 500, "1.21.3"],
  ["Practice Hub", "practice.vylo.gg", "Official", "Practice PvP", "US East", "online", 1000, "1.8.9"],
  ["Creative Plots", "build.vylo.gg", "Official", "Creative", "Asia (Singapore)", "maintenance", 800, "1.21.3"],
  ["Skyblock Prime", "sky.vylo.gg", "Partner", "Skyblock", "Asia (Mumbai)", "online", 2500, "1.20.1"],
  ["Hardcore SMP", "hc.vylo.gg", "Community", "Hardcore", "US West", "offline", 300, "1.21.3"],
  ["Builders Guild", "guild.play-mc.in", "Community", "Creative", "Asia (Mumbai)", "online", 400, "1.20.1"],
  ["Tournament Stage", "stage.vylo.gg", "Esports", "Tournament", "Asia (Mumbai)", "online", 600, "1.8.9"],
];
export const servers: T.GameServer[] = SRV.map(([name, address, type, mode, region, status, capacity, mcVersion], i) => {
  const on = status === "online" || status === "degraded";
  return {
    id: `SRV-${10 + i}`, name, address, type, mode, region, status, capacity, mcVersion,
    online: on ? Math.round(capacity * (0.25 + r() * 0.6)) : 0,
    uptime: status === "offline" ? 91.2 : Math.round((99 + r()) * 100) / 100,
    cpu: on ? int(28, status === "degraded" ? 96 : 78) : 0,
    ram: on ? int(40, 86) : 0,
    tps: on ? Math.round((status === "degraded" ? 15 + r() * 3 : 19.3 + r() * 0.7) * 10) / 10 : 0,
    featured: [0, 1, 8].includes(i),
    description: `${mode} server hosted in ${region}.`,
  };
});

// ───────────── Esports ─────────────
const MODES: [T.EsportsMode["name"], string, string, string][] = [
  ["BedWars", "Protect your bed, destroy theirs.", "4v4", "No teaming across teams. Bed defence builds allowed. Ranked games use the official map pool."],
  ["SkyWars", "Last player standing across floating islands.", "Solo", "No cross-teaming. Chest refill at 3:00. Void deaths count as eliminations."],
  ["Sword PvP", "Classic 1.8 sword duels.", "1v1", "Iron sword, full diamond armour. No macros or autoclickers beyond 16 CPS."],
  ["Crystal PvP", "End-crystal combat on modern versions.", "1v1", "Totems allowed (2). Anchors disabled in ranked."],
  ["UHC", "Ultra hardcore survival with natural regeneration disabled.", "Teams of 3", "Border shrinks at 45:00. Golden heads allowed. No strip mining below Y=-30."],
  ["Practice PvP", "Drills, bots and warm-up duels.", "1v1", "Unranked. Any kit. Respect the queue."],
];
export const esportsModes: T.EsportsMode[] = MODES.map(([name, description, teamSize, rules], i) => ({
  id: `MODE-${i + 1}`, name, description, teamSize, rules, ranked: name !== "Practice PvP", enabled: true,
  players: int(1200, 9800) - i * 400, matchesToday: int(300, 2400), avgQueueSec: int(8, 55),
}));

export const rankings: T.Ranking[] = [];
esportsModes.filter((m) => m.ranked).forEach((m) => {
  const pool = [...activeUsers].sort(() => r() - 0.5).slice(0, 30);
  pool.forEach((u) => {
    const wins = int(5, 240);
    rankings.push({ id: `RNK-${rankings.length + 1}`, userId: u.id, modeId: m.id, rating: int(900, 2900), wins, losses: int(3, Math.max(4, Math.round(wins * 0.9))), kills: wins * int(2, 6), streak: int(0, 12) });
  });
});

export const matchResults: T.MatchResult[] = Array.from({ length: 60 }, (_, i) => {
  const m = pick(esportsModes.filter((x) => x.ranked));
  const a = pick(activeUsers), b = pick(activeUsers.filter((x) => x.id !== a.id));
  const srv = servers.find((s) => s.mode === m.name) ?? servers[1]!;
  return { id: `MAT-${5000 + i}`, modeId: m.id, winnerUserId: a.id, loserUserId: b.id, score: m.name === "BedWars" ? `${int(1, 4)} beds` : `${int(1, 3)}-${int(0, 2)}`, durationMin: int(3, 28), playedAt: daysAgo(Math.floor(i / 6), int(0, 23)), serverId: srv.id };
});

const TEAM_NAMES: [string, string][] = [["Team Aurora", "AUR"], ["Nightfall", "NFL"], ["Pixel Kings", "PXK"], ["Void Walkers", "VOID"], ["Ember Squad", "EMB"], ["Skybound", "SKY"], ["Crimson Tide", "CRM"], ["Frostbite", "FRB"], ["Neon Ronin", "NRN"], ["Golden Hour", "GLD"], ["Shadow Pact", "SHP"], ["Iron Wolves", "IRW"], ["Lotus Gaming", "LTS"], ["Blaze Unit", "BLZ"], ["Echo Five", "EC5"], ["Monsoon", "MSN"]];
export const teams: T.Team[] = TEAM_NAMES.map(([name, tag], i) => {
  const memberIds = [0, 1, 2, 3].map((k) => activeUsers[(i * 4 + k) % activeUsers.length]!.id);
  return { id: `TEAM-${i + 1}`, name, tag, captainId: memberIds[0]!, memberIds, region: pick(["India", "India", "SEA", "Middle East", "Europe"]) };
});

function bracket(teamIds: string[], startMs: number, finished: number): T.TournamentMatch[] {
  const matches: T.TournamentMatch[] = [];
  let round = 1; let current = [...teamIds];
  while (current.length > 1) {
    const next: string[] = [];
    for (let k = 0; k < current.length; k += 2) {
      const a = current[k] ?? "", b = current[k + 1] ?? "";
      const done = round <= finished;
      const scoreA = done ? int(0, 3) : 0; let scoreB = done ? int(0, 3) : 0; if (done && scoreA === scoreB) scoreB = scoreA === 3 ? 2 : scoreA + 1;
      matches.push({ id: `M${round}-${k / 2 + 1}`, round, teamA: a, teamB: b, scoreA, scoreB, status: done ? "completed" : round === finished + 1 ? "live" : "scheduled", scheduledAt: iso(startMs + (round - 1) * 2 * HOUR + k * 600_000) });
      next.push(done ? (scoreA > scoreB ? a : b) : "");
    }
    current = next; round++;
  }
  return matches;
}
const T_DEFS: [string, number, T.TournamentStatus, number, number, number][] = [
  ["VYLO Winter Cup", 0, "registration", 24, 16, 100000],
  ["BedWars Diwali Clash", 0, "completed", -18, 8, 50000],
  ["SkyWars Solo Series", 1, "live", 0, 8, 25000],
  ["Sword PvP Masters S3", 2, "upcoming", 9, 8, 40000],
  ["Crystal PvP Open", 3, "draft", 40, 16, 30000],
  ["UHC Weekend Royale", 4, "completed", -32, 8, 20000],
  ["Practice League Week 6", 5, "cancelled", -4, 8, 0],
];
export const tournaments: T.Tournament[] = T_DEFS.map(([name, modeIdx, status, startOffset, maxTeams, prizePool], i) => {
  const startMs = NOW + startOffset * DAY;
  const shuffled = [...teams].sort(() => r() - 0.5);
  const regCount = status === "draft" ? 0 : status === "registration" ? 11 : maxTeams;
  const registrations: T.TournamentRegistration[] = shuffled.slice(0, regCount).map((t, k) => ({ teamId: t.id, status: status === "registration" ? (k < 7 ? "approved" : k < 10 ? "pending" : "rejected") : "approved", registeredAt: iso(startMs - int(3, 20) * DAY) }));
  const approved = registrations.filter((x) => x.status === "approved").map((x) => x.teamId);
  const rounds = Math.log2(maxTeams);
  const finished = status === "completed" ? rounds : status === "live" ? 1 : 0;
  const matches = ["registration", "draft", "cancelled"].includes(status) || approved.length < maxTeams ? [] : bracket(approved.slice(0, maxTeams), startMs, finished);
  const final = matches.find((m) => m.round === rounds);
  const winner = status === "completed" && final ? (final.scoreA > final.scoreB ? final.teamA : final.teamB) : "";
  const fmt = (n: number) => `₹${n.toLocaleString("en-IN")}`;
  return {
    id: `TRN-${400 + i}`, name, modeId: esportsModes[modeIdx]!.id,
    format: i === 5 ? "Round robin" : "Single elimination",
    status, startAt: iso(startMs), endAt: iso(startMs + (rounds * 2 + 1) * HOUR), registrationCloses: iso(startMs - 2 * DAY),
    maxTeams, teamSize: modeIdx === 0 ? 4 : modeIdx === 4 ? 3 : 1, prizePool,
    prizes: prizePool ? [`1st — ${fmt(prizePool * 0.5)}`, `2nd — ${fmt(prizePool * 0.3)}`, `3rd–4th — ${fmt(prizePool * 0.1)} each`] : [],
    rules: `${esportsModes[modeIdx]!.rules}\nCheck-in closes 30 minutes before start. Disputes must be filed within 15 minutes of a match ending.`,
    registrations, matches,
    disputes: status === "completed" || status === "live" ? [{ id: `DSP-${i}1`, matchId: matches[0]?.id ?? "", teamId: approved[1] ?? "", reason: "Opponent used a disallowed resource pack during round 1.", status: status === "live" ? "open" : "rejected", createdAt: iso(startMs + HOUR) }] : [],
    winnerTeamId: winner,
    serverId: servers.find((s) => s.mode === esportsModes[modeIdx]!.name)?.id ?? "SRV-21",
  };
});

// ───────────── Social ─────────────
const COMM: [string, T.CommunityType, T.Community["visibility"], string][] = [
  ["VYLO Builders", "Community", "public", "Official creative building community."], ["BedWars India", "Community", "public", "Asia's largest ranked BedWars community."],
  ["Studio Creators", "Creator hub", "public", "Share HUD layouts, presets and creator tips."], ["Team Aurora Fans", "Group", "public", "Fan group for Team Aurora."],
  ["Private+ Lounge", "Group", "private", "Private+ members-only lounge."], ["Night Owls SMP", "Clan", "invite_only", "Late-night Global SMP clan."],
  ["Crystal Academy", "Community", "public", "Learn Crystal PvP from top players."], ["Pixel Artists", "Creator hub", "public", "Pixel art and skin design."],
  ["Mumbai Gamers", "Group", "public", "Local players from Mumbai."], ["Speedrun Society", "Community", "public", "Any% and practice routes."],
  ["Void Walkers Clan", "Clan", "private", "Esports clan for Void Walkers."], ["Modpack Lab", "Community", "public", "Test and share curated modpacks."],
  ["Toxic Free Zone", "Group", "public", "Friendly casual group."], ["Trading Post", "Community", "public", "Cosmetic and in-game trading chat."],
];
export const communities: T.Community[] = COMM.map(([name, type, visibility, description], i) => {
  const memberIds = Array.from({ length: int(8, 24) }, () => randomUser());
  return {
    id: `COM-${200 + i}`, name, type, visibility, description,
    ownerId: memberIds[0]!, memberIds: [...new Set(memberIds)], members: int(80, 18000),
    status: i === 13 ? "restricted" : i === 12 ? "archived" : "active",
    createdAt: daysAgo(int(10, 330)), reports: i === 13 ? 9 : int(0, 3), postsPerDay: int(4, 520),
  };
});
export const socialReports: T.SocialReport[] = Array.from({ length: 14 }, (_, i) => ({
  id: `SRP-${600 + i}`, communityId: pick(communities).id, reporterUserId: randomUser(), targetUserId: randomUser(),
  content: pick(["Selling accounts for cheap, DM me", "Free Private+ cape link: vylo-free.xyz", "You are trash, uninstall", "Join my server, better than VYLO", "Spam spam spam spam", "Posting someone's personal address"]),
  reason: pick(["Scam", "Harassment", "Spam", "Advertising", "Personal information"]),
  status: i < 7 ? "open" : i < 11 ? "removed" : "dismissed", createdAt: daysAgo(Math.floor(i / 2), int(0, 23)),
}));

// ───────────── Moderation, bans & appeals ─────────────
const REASONS: [string, string, T.ModCase["source"], T.Severity][] = [
  ["Cheating (fly hack)", "Unusual vertical movement during ranked BedWars.", "Esports match", "high"],
  ["Harassment in chat", "Repeated insults towards another player in global chat.", "Chat", "medium"],
  ["Scam link", "Posted phishing link promising free capes.", "Community", "critical"],
  ["Griefing", "Destroyed builds on a protected plot.", "Server", "low"],
  ["Inappropriate skin", "Profile skin contains offensive imagery.", "Profile", "medium"],
  ["Autoclicker suspected", "CPS consistently above 22 in Sword PvP.", "Automod", "high"],
  ["Spam", "Same advertisement posted 40 times in 2 minutes.", "Chat", "low"],
  ["Hate speech", "Slurs used in team voice room.", "Chat", "critical"],
];
export const modCases: T.ModCase[] = Array.from({ length: 48 }, (_, i) => {
  const [reason, content, source, severity] = REASONS[i % REASONS.length]!;
  const type = weighted<T.ModCaseType>([["report", 60], ["warning", 25], ["mute", 15]]);
  const status = type === "report" ? weighted<T.ModCaseStatus>([["open", 45], ["in_review", 20], ["resolved", 25], ["dismissed", 10]]) : "resolved";
  const mods = admins.filter((a) => a.roleId === "role-mod" || a.roleId === "role-super");
  const at = NOW - Math.floor(i / 3) * DAY - int(0, 23) * HOUR;
  return {
    id: `MOD-${3000 + i}`, type, targetUserId: i === 0 ? users[6]!.id : randomUser(), reporterUserId: source === "Automod" ? "" : randomUser(),
    reason, content, source, severity, status,
    moderatorId: status === "open" ? "" : pick(mods).id,
    durationHours: type === "mute" ? pick([1, 6, 24, 72]) : 0,
    createdAt: iso(at), resolvedAt: status === "resolved" || status === "dismissed" ? iso(at + int(1, 20) * HOUR) : "",
  };
});

export const bans: T.Ban[] = Array.from({ length: 26 }, (_, i) => {
  const bannedUsers = users.filter((u) => u.status === "banned");
  const user = i < bannedUsers.length ? bannedUsers[i]! : pick(users);
  const type: T.BanType = i % 3 === 1 ? "permanent" : "temporary";
  const startDays = int(0, 120);
  const durationDays = type === "temporary" ? pick([1, 3, 7, 14, 30]) : 0;
  const expiresMs = NOW - startDays * DAY + durationDays * DAY;
  const status: T.BanStatus = i < bannedUsers.length ? "active" : type === "temporary" && expiresMs < NOW ? "expired" : chance(0.35) ? "lifted" : type === "permanent" ? "active" : "active";
  const [reason, evidence] = REASONS[(i * 3) % REASONS.length]!;
  return {
    id: `BAN-${2100 + i}`, userId: user.id, type, reason, evidence: `${evidence} Evidence clip attached to case.`, durationDays,
    issuedBy: pick(admins.filter((a) => ["role-mod", "role-super", "role-admin"].includes(a.roleId))).id,
    startedAt: daysAgo(startDays, int(0, 23)), expiresAt: type === "temporary" ? iso(expiresMs) : "",
    status, liftedAt: status === "lifted" ? daysAgo(Math.max(0, startDays - 2)) : "", liftReason: status === "lifted" ? "Appeal approved after review." : "",
  };
});
export const appeals: T.Appeal[] = bans.filter((_, i) => i % 2 === 0).slice(0, 12).map((b, i) => {
  const status: T.AppealStatus = i < 5 ? "pending" : i < 8 ? "approved" : "rejected";
  return {
    id: `APL-${800 + i}`, banId: b.id, userId: b.userId,
    message: pick(["My account was flagged by mistake — I was using an approved modpack.", "I'm sorry for my behaviour, it won't happen again. Please give me another chance.", "My brother used my account. I've changed my password since.", "The autoclicker detection was wrong, I'm a jitter clicker. Happy to record a handcam."]),
    submittedAt: iso(new Date(b.startedAt).getTime() + int(1, 3) * DAY), status,
    reviewerId: status === "pending" ? "" : "adm-3", decisionNote: status === "approved" ? "Evidence reviewed — false positive." : status === "rejected" ? "Clear evidence of rule violation." : "", decidedAt: status === "pending" ? "" : daysAgo(int(0, 10)),
  };
});

// ───────────── Support ─────────────
const TICKETS: [string, T.TicketCategory, T.TicketPriority, string][] = [
  ["Launcher won't start after 2.4.0 update", "Launcher", "high", "After updating to 2.4.0 the launcher closes immediately on Windows 11."],
  ["Paid for Private but still on Studio", "Billing", "urgent", "I paid ₹349 via UPI but my account still shows Studio."],
  ["Cape not showing in game", "Store", "medium", "Bought Aurora Wings, it isn't visible to my friends."],
  ["Can't link Minecraft account", "Account", "medium", "Microsoft sign-in loops back to the login page."],
  ["Android controller buttons swapped", "Android", "low", "Xbox controller A and B are reversed on Android 0.9.2."],
  ["Lag spikes on Global SMP", "Servers", "medium", "Getting 2-second freezes every few minutes on smp.vylo.gg."],
  ["Refund for duplicate purchase", "Billing", "high", "I was charged twice for the Founders Bundle."],
  ["Winter Cup team registration", "Esports", "low", "How do I add a substitute to my team?"],
  ["Crash on 1.21.3 with shaders", "Client", "high", "The client crashes when enabling shader profiles."],
  ["Change account email", "Account", "low", "I want to move my VYLO account to a new email."],
];
export const tickets: T.Ticket[] = Array.from({ length: 42 }, (_, i) => {
  const [subject, category, priority, body] = TICKETS[i % TICKETS.length]!;
  const user = i < 3 ? users[i]! : pick(users);
  const status = weighted<T.TicketStatus>([["open", 30], ["pending", 12], ["in_progress", 20], ["resolved", 28], ["closed", 10]]);
  const created = NOW - Math.floor(i * 0.9) * DAY - int(0, 20) * HOUR;
  const agents = admins.filter((a) => a.roleId === "role-support" || a.roleId === "role-admin");
  const assignee = status === "open" && chance(0.5) ? "" : pick(agents).id;
  const agentName = admins.find((a) => a.id === assignee)?.name ?? "Luna Ito";
  const messages: T.TicketMessage[] = [{ id: "m1", from: "user", authorName: user.name, body, at: iso(created) }];
  if (status !== "open") messages.push({ id: "m2", from: "staff", authorName: agentName, body: "Thanks for reaching out! We're looking into this now and will update you shortly.", at: iso(created + 40 * 60_000) });
  if (status === "resolved" || status === "closed") messages.push({ id: "m3", from: "staff", authorName: agentName, body: "This should now be fixed. Let us know if anything else comes up.", at: iso(created + 5 * HOUR) });
  if (status === "pending") messages.push({ id: "m3", from: "staff", authorName: agentName, body: "Could you share your launcher log file (Settings → Help → Export logs)?", at: iso(created + 2 * HOUR) });
  return {
    id: `TKT-${2400 + i}`, subject, userId: user.id, category, priority, status, assigneeId: assignee,
    createdAt: iso(created), updatedAt: messages[messages.length - 1]!.at, messages,
    notes: i % 4 === 0 ? [{ id: "n1", authorId: "adm-5", body: "Checked payment provider — awaiting webhook replay.", at: iso(created + HOUR) }] : [],
    resolution: status === "resolved" || status === "closed" ? "Issue resolved by support." : "",
  };
});

// ───────────── Website ─────────────
export const homepage: T.HomepageConfig = {
  headline: "One identity for the entire Minecraft experience",
  description: "VYLO brings clients, launchers, multiplayer, esports and community together under one player identity.",
  backgroundImage: "",
  liveWallpaperEnabled: true,
  liveWallpaperVideoUrl: "/media/cherry-leaves-1080p.mp4",
  primaryCta: { label: "Download VYLO", href: "/download" },
  secondaryCta: { label: "Compare editions", href: "/#editions" },
  ecosystemCards: [
    { id: "eco-1", title: "Clients", text: "Lite, Studio, Private and Private+ editions.", visible: true },
    { id: "eco-2", title: "Launchers", text: "Windows and Android launchers with cloud profiles.", visible: true },
    { id: "eco-3", title: "Global SMP", text: "Official multiplayer worlds for every player.", visible: true },
    { id: "eco-4", title: "Esports", text: "Ranked BedWars, SkyWars, PvP and tournaments.", visible: true },
    { id: "eco-5", title: "Social", text: "Friends, communities and voice rooms.", visible: false },
  ],
  featuredProductIds: ["SP-2", "SP-40", "SP-10"],
  banners: [
    { id: "ban-1", text: "Winter Cup registrations are open — ₹1,00,000 prize pool", href: "/esports", active: true, tone: "brand" },
    { id: "ban-2", text: "Scheduled maintenance for Creative Plots on 9 Nov, 02:00–04:00 IST", href: "/status", active: false, tone: "warning" },
  ],
  newsCount: 3,
  sections: [
    { id: "hero", name: "Hero", visible: true }, { id: "ecosystem", name: "Ecosystem cards", visible: true }, { id: "editions", name: "Editions", visible: true },
    { id: "featured", name: "Featured products", visible: true }, { id: "news", name: "News", visible: true }, { id: "esports", name: "Esports highlight", visible: true },
    { id: "faq", name: "FAQ", visible: false }, { id: "download", name: "Download CTA", visible: true },
  ],
};

const PAGES: [string, string, string, T.SitePage["visibility"], T.SitePage["status"]][] = [
  ["About VYLO", "about", "The story and mission behind the VYLO ecosystem.", "public", "published"],
  ["Download", "download", "Download VYLO for Windows and Android.", "public", "published"],
  ["Editions", "editions", "Compare Lite, Studio, Private and Private+.", "public", "published"],
  ["Esports", "esports", "Competitive modes, rankings and tournaments.", "public", "published"],
  ["Community guidelines", "guidelines", "Rules that keep VYLO welcoming.", "public", "published"],
  ["Privacy policy", "privacy", "How VYLO handles personal data.", "public", "published"],
  ["Terms of service", "terms", "Terms for using VYLO products.", "public", "published"],
  ["Creator program", "creators", "Partner with VYLO as a creator.", "public", "draft"],
  ["Private+ lounge", "lounge", "Exclusive page for Private+ members.", "members", "published"],
  ["Android beta", "android-beta", "Join the Android launcher beta.", "unlisted", "draft"],
];
export const sitePages: T.SitePage[] = PAGES.map(([title, slug, description, visibility, status], i) => ({
  id: `PAGE-${i + 1}`, title, slug: `/${slug}`, description, visibility, status,
  content: `# ${title}\n\n${description}\n\nVYLO brings clients, launchers, multiplayer, competition and community together through one player identity.`,
  seoTitle: `${title} — VYLO`, seoDescription: description, updatedAt: daysAgo(int(0, 60)), authorId: pick(["adm-1", "adm-8", "adm-2"]),
}));

const NEWS: [string, T.NewsCategory, T.NewsPost["status"], boolean, number][] = [
  ["VYLO Launcher 2.4 is here", "Update", "published", true, -5], ["Winter Cup registrations are open", "Esports", "published", true, -2],
  ["Introducing VYLO Private+", "Announcement", "published", false, -40], ["Android launcher 0.9.2 beta", "Update", "published", false, -14],
  ["October performance report", "Community", "published", false, -7], ["Founders Bundle returns", "Store", "published", false, -20],
  ["Cloud sync is coming", "Announcement", "scheduled", false, 6], ["Creative Plots maintenance", "Announcement", "scheduled", false, 2],
  ["Builders Battle recap", "Community", "draft", false, 0], ["Android 1.0 launch plan", "Announcement", "draft", false, 0],
  ["Diwali Clash results", "Esports", "published", false, -17], ["New ELITE name colours", "Store", "published", false, -9],
];
export const news: T.NewsPost[] = NEWS.map(([title, category, status, featured, offset], i) => ({
  id: `NEWS-${i + 1}`, title, category, status, featured, hue: (i * 53) % 360, image: "",
  excerpt: `${title}. Here's everything you need to know.`,
  body: `${title}.\n\nThe VYLO team has been working hard on this. Read on for the details, timelines and what it means for players across every edition.`,
  publishAt: offset <= 0 ? daysAgo(-offset, int(0, 8)) : daysAhead(offset), authorId: pick(["adm-1", "adm-8", "adm-2"]),
  views: status === "published" ? int(1200, 24000) : 0,
}));

const CL: [T.ChangelogEntry["product"], T.Platform, string, string, string[], string[], number][] = [
  ["Launcher", "Windows", "2.5.0-beta.2", "Cloud sync beta", ["Cloud sync for launcher settings", "Faster modpack installs"], ["Fixed Java detection on ARM laptops"], 1],
  ["Launcher", "Windows", "2.4.0", "Profile switcher", ["New profile switcher", "Incremental updates", "Refreshed launcher UI"], ["Fixed sign-in loop for some Microsoft accounts", "Reduced memory usage at idle"], 5],
  ["Launcher", "Windows", "2.3.2", "Security patch", [], ["Patched token refresh vulnerability"], 54],
  ["Launcher", "Android", "0.9.2", "Controller support", ["Gamepad mapping", "Smaller install size"], ["Fixed touch drift on some devices"], 14],
  ["Client", "Windows", "1.21.3-v7", "Performance refresh", ["Updated performance mods", "Shader profile switching"], ["Fixed crash when toggling shaders", "Fixed HUD scale on 4K"], 10],
  ["Client", "Windows", "1.21.4-beta.1", "1.21.4 preview", ["Experimental 1.21.4 support"], [], 2],
  ["Client", "Windows", "1.21.3-p4", "Private theme pack", ["Premium theme pack", "Priority support widget"], ["Fixed ELITE badge flicker"], 8],
];
export const changelog: T.ChangelogEntry[] = CL.map(([product, platform, version, title, feats, fixes, ago], i) => ({ id: `CL-${i + 1}`, product, platform, version, title, features: feats, fixes, releasedAt: daysAgo(ago), published: i !== 5 }));

const RM: [string, string, T.RoadmapStatus, T.RoadmapItem["area"], string][] = [
  ["Profile switcher", "Switch between profiles instantly.", "available", "Launcher", "Shipped"], ["Android controller support", "Gamepads on Android.", "available", "Android", "Shipped"],
  ["Animated ELITE identity", "Animated name tags for Private+.", "available", "Client", "Shipped"], ["Ranked queue", "Competitive matchmaking.", "available", "Esports", "Shipped"],
  ["Cloud sync", "Sync settings across devices.", "in_development", "Launcher", "Dec 2026"], ["Replay editor", "Record and edit sessions.", "in_development", "Client", "Q1 2027"],
  ["Community hubs", "Communities inside the client.", "in_development", "Social", "Q1 2027"], ["Android 1.0", "Stable Android launcher.", "in_development", "Android", "Jan 2027"],
  ["Cinematic camera", "Keyframed camera paths.", "planned", "Client", "Q2 2027"], ["Team voice", "Voice rooms for teams.", "planned", "Social", "Q2 2027"],
  ["Gift cards", "Gift memberships and cosmetics.", "planned", "Store", "Q2 2027"], ["Offline mode", "Single-player without network.", "planned", "Launcher", "Q2 2027"],
  ["Practice arenas", "Bots and drills.", "coming_soon", "Esports", "Jan 2027"], ["Voice rooms", "Low-latency party voice.", "coming_soon", "Social", "Dec 2026"],
  ["Seasonal battle pass", "Earn cosmetics by playing.", "coming_soon", "Store", "Feb 2027"],
];
export const roadmap: T.RoadmapItem[] = RM.map(([title, description, status, area, eta], i) => ({ id: `RM-${i + 1}`, title, description, status, area, eta, votes: int(40, 3200), order: i }));

const FAQS: [string, string, T.Faq["category"]][] = [
  ["Is VYLO free?", "Yes. VYLO Lite and Studio are free. Private (₹349/month) and Private+ (₹799/month) unlock premium features.", "General"],
  ["What is a VYLO ID?", "Your VYLO ID is the single identity used across clients, launchers, servers, esports and the store.", "General"],
  ["Which Minecraft versions are supported?", "The launcher supports 1.8.9 through 1.21.4. Each edition lists its supported versions on the download page.", "Launcher"],
  ["How do I install the Windows launcher?", "Download the installer from the Download page, run it and sign in with your Microsoft account.", "Launcher"],
  ["Is there an Android launcher?", "Yes — the Android launcher is in beta for Private and Private+ members.", "Launcher"],
  ["How do I upgrade to Private+?", "Open Store → Memberships, choose Private+ and complete checkout. The upgrade applies instantly.", "Memberships"],
  ["Can I cancel my membership?", "Yes. Cancel anytime from Account → Membership. You keep benefits until the renewal date.", "Memberships"],
  ["What is VYLO ELITE?", "ELITE is the animated identity included with Private+, including name colours and exclusive badges.", "Memberships"],
  ["How do I link my Minecraft account?", "Go to Account → Connections and sign in with Microsoft to link your Minecraft profile.", "Account"],
  ["How many devices can I use?", "Lite allows 2 devices, Private 3 and Private+ 5. Manage devices from Account → Devices.", "Account"],
  ["How do I join Global SMP?", "Select Global SMP from the server list in VYLO or connect to smp.vylo.gg.", "Servers"],
  ["How do ranked modes work?", "Ranked modes use a rating system. Win matches to climb the leaderboard each season.", "Esports"],
  ["How do I register for a tournament?", "Team captains register from the Esports page while registration is open.", "Esports"],
  ["How do I appeal a ban?", "Submit an appeal from the ban notice in the launcher. Our moderators review appeals within 72 hours.", "General"],
];
export const faqs: T.Faq[] = FAQS.map(([question, answer, category], i) => ({ id: `FAQ-${i + 1}`, question, answer, category, order: i, published: i !== 4 }));

// ───────────── System ─────────────
export const services: T.ServiceHealth[] = [
  { id: "svc-web", name: "Website", group: "Website", state: "operational", uptime: 99.99, latencyMs: 82, checkedAt: daysAgo(0), region: "Global edge" },
  { id: "svc-api", name: "Public API", group: "Platform", state: "operational", uptime: 99.97, latencyMs: 124, checkedAt: daysAgo(0), region: "Asia (Mumbai)" },
  { id: "svc-auth", name: "Authentication", group: "Platform", state: "operational", uptime: 99.98, latencyMs: 96, checkedAt: daysAgo(0), region: "Asia (Mumbai)" },
  { id: "svc-db", name: "Database", group: "Platform", state: "operational", uptime: 99.995, latencyMs: 14, checkedAt: daysAgo(0), region: "Asia (Mumbai)" },
  { id: "svc-cdn", name: "CDN", group: "Delivery", state: "degraded", uptime: 99.82, latencyMs: 310, checkedAt: daysAgo(0), region: "Global edge" },
  { id: "svc-dl", name: "Download service", group: "Delivery", state: "operational", uptime: 99.95, latencyMs: 140, checkedAt: daysAgo(0), region: "Global edge" },
  { id: "svc-game", name: "Game servers", group: "Game", state: "operational", uptime: 99.9, latencyMs: 38, checkedAt: daysAgo(0), region: "Multi-region" },
  { id: "svc-pay", name: "Payments", group: "Platform", state: "operational", uptime: 99.96, latencyMs: 210, checkedAt: daysAgo(0), region: "Asia (Mumbai)" },
];
export const alerts: T.SystemAlert[] = [
  { id: "ALT-1", title: "CDN latency elevated in Southeast Asia", serviceId: "svc-cdn", level: "warning", status: "open", createdAt: daysAgo(0, 2), message: "p95 latency above 300 ms for the SEA edge." },
  { id: "ALT-2", title: "Crystal PvP server TPS below 16", serviceId: "svc-game", level: "warning", status: "acknowledged", createdAt: daysAgo(0, 5), message: "crystal.vylo.gg reporting degraded tick rate." },
  { id: "ALT-3", title: "Hardcore SMP offline", serviceId: "svc-game", level: "critical", status: "open", createdAt: daysAgo(1), message: "hc.vylo.gg is not responding to health checks." },
  { id: "ALT-4", title: "Payment webhook retries", serviceId: "svc-pay", level: "info", status: "resolved", createdAt: daysAgo(3), message: "3 webhooks retried successfully." },
];
export const maintenance: T.MaintenanceWindow[] = [
  { id: "MW-1", title: "Creative Plots storage upgrade", serviceIds: ["svc-game"], startAt: daysAhead(1, -6), endAt: daysAhead(1, -4), status: "scheduled", notes: "Players will be moved to the lobby." },
  { id: "MW-2", title: "Database minor version upgrade", serviceIds: ["svc-db", "svc-api"], startAt: daysAhead(6), endAt: daysAhead(6, 1), status: "scheduled", notes: "Read-only mode for ~10 minutes." },
  { id: "MW-3", title: "CDN certificate rotation", serviceIds: ["svc-cdn"], startAt: daysAgo(9), endAt: daysAgo(9, -1), status: "completed", notes: "" },
];

export const settings: T.Settings = {
  siteName: "VYLO", supportEmail: "support@vylo.gg", timezone: "Asia/Kolkata", currency: "INR", language: "English (India)",
  logoUrl: "", accentHue: 5, theme: "dark", compactTables: false,
  maintenanceMode: false, maintenanceMessage: "VYLO is undergoing scheduled maintenance. We'll be back shortly.",
  registrationsOpen: true, requireEmailVerification: true,
  notifications: { newTicket: true, failedPayment: true, serverDown: true, newAppeal: true, weeklyDigest: false },
  emailTemplates: [
    { id: "tpl-welcome", name: "Welcome", subject: "Welcome to VYLO, {{name}}", body: "Hi {{name}},\n\nYour VYLO ID {{vlyo_id}} is ready. Download the launcher to get started.", enabled: true },
    { id: "tpl-receipt", name: "Purchase receipt", subject: "Your VYLO receipt {{order_id}}", body: "Thanks for your purchase of {{item}} for {{amount}}.", enabled: true },
    { id: "tpl-renewal", name: "Membership renewal", subject: "Your {{edition}} membership renews soon", body: "Your membership renews on {{date}}.", enabled: true },
    { id: "tpl-ban", name: "Ban notice", subject: "Your VYLO account has been restricted", body: "Reason: {{reason}}. You can appeal from the launcher.", enabled: true },
  ],
  launcher: { forceUpdateBelow: "2.3.0", telemetry: true, crashReports: true, cdnRegion: "Asia (Mumbai)" },
  sessionTimeoutMin: 60,
};

export const savedReports: T.SavedReport[] = [
  { id: "RPT-1", name: "Weekly registrations", type: "Users", from: daysAgo(7).slice(0, 10), to: daysAgo(0).slice(0, 10), createdAt: daysAgo(0, 3), createdBy: "adm-1", rows: 7, schedule: "weekly" },
  { id: "RPT-2", name: "October revenue", type: "Revenue", from: "2026-10-01", to: "2026-10-31", createdAt: daysAgo(6), createdBy: "adm-7", rows: 31, schedule: "monthly" },
  { id: "RPT-3", name: "Launcher downloads (30d)", type: "Downloads", from: daysAgo(30).slice(0, 10), to: daysAgo(0).slice(0, 10), createdAt: daysAgo(2), createdBy: "adm-2", rows: 30, schedule: "none" },
  { id: "RPT-4", name: "Membership churn", type: "Memberships", from: daysAgo(90).slice(0, 10), to: daysAgo(0).slice(0, 10), createdAt: daysAgo(4), createdBy: "adm-7", rows: 4, schedule: "monthly" },
  { id: "RPT-5", name: "Server health snapshot", type: "Servers", from: daysAgo(1).slice(0, 10), to: daysAgo(0).slice(0, 10), createdAt: daysAgo(1), createdBy: "adm-2", rows: 12, schedule: "daily" },
  { id: "RPT-6", name: "Esports season participation", type: "Esports", from: daysAgo(60).slice(0, 10), to: daysAgo(0).slice(0, 10), createdAt: daysAgo(8), createdBy: "adm-1", rows: 6, schedule: "none" },
];

// ───────────── Time series (last 180 days) ─────────────
// Sign-ups and revenue are derived from the user and order records so charts match the tables.
// Downloads, DAU, players and matches are platform telemetry (anonymous downloads included).
const dayKey = (isoStr: string) => isoStr.slice(0, 10);
const signupsByDay = new Map<string, number>();
users.forEach((u) => signupsByDay.set(dayKey(u.joinedAt), (signupsByDay.get(dayKey(u.joinedAt)) ?? 0) + 1));
const revenueByDay = new Map<string, number>();
orders.filter((o) => o.status === "paid").forEach((o) => revenueByDay.set(dayKey(o.createdAt), (revenueByDay.get(dayKey(o.createdAt)) ?? 0) + o.amount));
export const dailyMetrics: T.DailyMetric[] = Array.from({ length: 180 }, (_, k) => {
  const d = 179 - k;
  const date = daysAgo(d).slice(0, 10);
  const trend = 1 + k / 180;
  const weekend = [0, 6].includes(new Date(NOW - d * DAY).getUTCDay()) ? 1.25 : 1;
  const wave = 1 + Math.sin(k / 9) * 0.08;
  return {
    date,
    signups: signupsByDay.get(date) ?? 0,
    dau: Math.round(users.length * 0.32 * trend * weekend * wave + r() * 20),
    downloadsWindows: Math.round(1900 * trend * weekend * wave + r() * 300),
    downloadsAndroid: Math.round(420 * trend * trend * weekend + r() * 90),
    revenue: revenueByDay.get(date) ?? 0,
    activePlayers: Math.round(6800 * trend * weekend * wave + r() * 800),
    matches: Math.round(5200 * trend * weekend + r() * 700),
  };
});

// ───────────── Audit log & notifications ─────────────
const AUDIT: [string, T.AuditLog["action"], string, string, string, string][] = [
  ["adm-1", "publish", "releases", "REL-702", "Windows launcher 2.4.0", "Published release"],
  ["adm-3", "create", "bans", "BAN-2100", "Noah Reyes", "Issued 7-day ban"],
  ["adm-2", "update", "store", "SP-40", "Founders Bundle", "Changed price ₹349 → ₹299"],
  ["adm-5", "update", "support", "TKT-2401", "Paid for Private but still on Studio", "Replied to ticket"],
  ["adm-8", "create", "news", "NEWS-2", "Winter Cup registrations are open", "Created article"],
  ["system", "status", "servers", "SRV-17", "Creative Plots", "Status online → maintenance"],
  ["adm-7", "update", "payments", "PAY-90410", "PAY-90410", "Refunded payment"],
  ["adm-1", "update", "settings", "settings", "Settings", "Updated notification settings"],
  ["adm-2", "create", "tournaments", "TRN-400", "VYLO Winter Cup", "Opened registrations"],
  ["adm-4", "create", "moderation", "MOD-3002", "Scam link", "Muted user for 24 hours"],
  ["adm-1", "login", "admins", "adm-1", "Gaffar Hussain", "Signed in"],
  ["adm-8", "update", "homepage", "homepage", "Homepage", "Updated hero headline"],
];
export const auditLogs: T.AuditLog[] = Array.from({ length: 90 }, (_, i) => {
  const [adminId, action, module, recordId, recordLabel, summary] = AUDIT[i % AUDIT.length]!;
  return {
    id: `LOG-${9900 - i}`, adminId, action, module, recordId, recordLabel, summary,
    before: action === "update" || action === "status" ? JSON.stringify({ status: "previous" }) : "",
    after: action === "delete" ? "" : JSON.stringify({ status: action === "status" ? "maintenance" : "updated" }),
    at: iso(NOW - i * 2.7 * HOUR - int(0, 50) * 60_000),
    ip: adminId === "system" ? "10.0.0.1" : `103.21.${(i * 7) % 255}.${(i * 13) % 255}`,
  };
});

export const notifications: T.AdminNotification[] = [
  { id: "NT-1", title: "5 appeals awaiting review", body: "Oldest appeal submitted 3 days ago.", module: "bans", at: daysAgo(0, 1), read: false },
  { id: "NT-2", title: "Hardcore SMP is offline", body: "hc.vylo.gg failed health checks.", module: "servers", at: daysAgo(0, 2), read: false },
  { id: "NT-3", title: "Urgent ticket: payment not applied", body: "TKT-2401 from Maya Patel.", module: "support", at: daysAgo(0, 3), read: false },
  { id: "NT-4", title: "Winter Cup: 3 team registrations pending", body: "Approve or reject before registration closes.", module: "tournaments", at: daysAgo(0, 6), read: false },
  { id: "NT-5", title: "Launcher 2.5.0-beta.2 published", body: "Beta channel rollout at 100%.", module: "releases", at: daysAgo(1), read: true },
  { id: "NT-6", title: "CDN latency elevated", body: "SEA edge p95 above 300 ms.", module: "status", at: daysAgo(0, 2), read: false },
];

export const COUNTRIES_LIST = [...new Set(COUNTRIES)];
export { EDITIONS };
