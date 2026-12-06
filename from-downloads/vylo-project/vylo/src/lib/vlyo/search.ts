// Global search index across the VYLO sample data.
import type { DB } from "./store";
import { MODULES, type AdminPath } from "./modules";
import { inr } from "./format";

export interface SearchHit { key: string; kind: string; module: string; path: AdminPath; id?: string; title: string; sub: string }

type Source = { kind: string; module: string; path: AdminPath; rows: (db: DB) => { id: string; title: string; sub: string; text: string }[] };

const SOURCES: Source[] = [
  { kind: "User", module: "users", path: "/admin/users", rows: (db) => db.users.map((u) => ({ id: u.id, title: u.name, sub: `${u.id} · @${u.username} · ${u.edition}`, text: `${u.name} ${u.username} ${u.email} ${u.id} ${u.minecraftName}` })) },
  { kind: "Order", module: "orders", path: "/admin/orders", rows: (db) => db.orders.map((o) => ({ id: o.id, title: `${o.id} · ${o.items[0]?.name ?? "Order"}`, sub: `${inr(o.amount)} · ${o.status}`, text: `${o.id} ${o.items.map((i) => i.name).join(" ")} ${o.userId}` })) },
  { kind: "Payment", module: "payments", path: "/admin/payments", rows: (db) => db.payments.map((p) => ({ id: p.id, title: `${p.id} · ${p.reference}`, sub: `${inr(p.amount)} · ${p.provider} · ${p.status}`, text: `${p.id} ${p.reference} ${p.orderId}` })) },
  { kind: "Release", module: "releases", path: "/admin/releases", rows: (db) => db.releases.map((r) => ({ id: r.id, title: `${db.clientProducts.find((p) => p.id === r.productId)?.name ?? "Release"} ${r.version}`, sub: `${r.platform} · ${r.channel} · ${r.status}`, text: `${r.version} ${r.fileName} ${r.platform} ${r.channel}` })) },
  { kind: "Product", module: "client", path: "/admin/client-launcher", rows: (db) => db.clientProducts.map((p) => ({ id: p.id, title: p.name, sub: `${p.kind} · ${p.platform} · v${p.latestVersion}`, text: `${p.name} ${p.tagline}` })) },
  { kind: "Server", module: "servers", path: "/admin/servers", rows: (db) => db.servers.map((s) => ({ id: s.id, title: s.name, sub: `${s.address} · ${s.status}`, text: `${s.name} ${s.address} ${s.mode} ${s.region}` })) },
  { kind: "Tournament", module: "tournaments", path: "/admin/tournaments", rows: (db) => db.tournaments.map((t) => ({ id: t.id, title: t.name, sub: `${t.status} · ${inr(t.prizePool)} prize pool`, text: `${t.name} ${t.format}` })) },
  { kind: "Team", module: "tournaments", path: "/admin/tournaments", rows: (db) => db.teams.map((t) => ({ id: t.id, title: `${t.name} [${t.tag}]`, sub: `${t.memberIds.length} players · ${t.region}`, text: `${t.name} ${t.tag}` })) },
  { kind: "Ticket", module: "support", path: "/admin/support", rows: (db) => db.tickets.map((t) => ({ id: t.id, title: t.subject, sub: `${t.id} · ${t.priority} · ${t.status}`, text: `${t.id} ${t.subject} ${t.category}` })) },
  { kind: "Ban", module: "bans", path: "/admin/bans", rows: (db) => db.bans.map((b) => ({ id: b.id, title: `${b.id} · ${db.users.find((u) => u.id === b.userId)?.name ?? b.userId}`, sub: `${b.type} · ${b.status} · ${b.reason}`, text: `${b.id} ${b.reason} ${b.userId}` })) },
  { kind: "Moderation case", module: "moderation", path: "/admin/moderation", rows: (db) => db.modCases.map((m) => ({ id: m.id, title: `${m.id} · ${m.reason}`, sub: `${m.type} · ${m.status}`, text: `${m.id} ${m.reason} ${m.content}` })) },
  { kind: "Device", module: "devices", path: "/admin/devices", rows: (db) => db.devices.map((d) => ({ id: d.id, title: d.name, sub: `${d.deviceId} · ${d.os}`, text: `${d.name} ${d.deviceId} ${d.os} ${d.ip}` })) },
  { kind: "Feature", module: "features", path: "/admin/features", rows: (db) => db.features.map((f) => ({ id: f.id, title: f.name, sub: `${f.category} · ${f.status}`, text: `${f.name} ${f.description}` })) },
  { kind: "Store product", module: "store", path: "/admin/store", rows: (db) => db.storeProducts.map((p) => ({ id: p.id, title: p.name, sub: `${p.category} · ${inr(p.price)}`, text: `${p.name} ${p.description}` })) },
  { kind: "Cosmetic", module: "cosmetics", path: "/admin/cosmetics", rows: (db) => db.cosmetics.map((c) => ({ id: c.id, title: c.name, sub: `${c.type} · ${c.rarity}`, text: `${c.name} ${c.type}` })) },
  { kind: "Community", module: "social", path: "/admin/social", rows: (db) => db.communities.map((c) => ({ id: c.id, title: c.name, sub: `${c.type} · ${c.members.toLocaleString("en-IN")} members`, text: `${c.name} ${c.description}` })) },
  { kind: "Subscription", module: "memberships", path: "/admin/memberships", rows: (db) => db.subscriptions.filter((s) => s.price > 0).map((s) => ({ id: s.id, title: `${s.id} · ${db.users.find((u) => u.id === s.userId)?.name ?? s.userId}`, sub: `${s.edition} · ${s.status}`, text: `${s.id} ${s.edition} ${s.userId}` })) },
  { kind: "Article", module: "news", path: "/admin/news", rows: (db) => db.news.map((n) => ({ id: n.id, title: n.title, sub: `${n.category} · ${n.status}`, text: `${n.title} ${n.excerpt}` })) },
  { kind: "Page", module: "pages", path: "/admin/pages", rows: (db) => db.sitePages.map((p) => ({ id: p.id, title: p.title, sub: p.slug, text: `${p.title} ${p.slug}` })) },
  { kind: "FAQ", module: "faq", path: "/admin/faq", rows: (db) => db.faqs.map((f) => ({ id: f.id, title: f.question, sub: f.category, text: `${f.question} ${f.answer}` })) },
  { kind: "Roadmap", module: "changelog", path: "/admin/changelog", rows: (db) => db.roadmap.map((r) => ({ id: r.id, title: r.title, sub: `${r.area} · ${r.status}`, text: `${r.title} ${r.description}` })) },
  { kind: "Admin", module: "admins", path: "/admin/admins", rows: (db) => db.admins.map((a) => ({ id: a.id, title: a.name, sub: `${a.email} · ${a.title}`, text: `${a.name} ${a.email}` })) },
  { kind: "Role", module: "roles", path: "/admin/roles", rows: (db) => db.roles.map((r) => ({ id: r.id, title: r.name, sub: r.description, text: `${r.name} ${r.description}` })) },
];

export function searchAll(db: DB, query: string, limitPerKind = 4): SearchHit[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const hits: SearchHit[] = MODULES.filter((m) => `${m.title} ${m.keywords} ${m.group}`.toLowerCase().includes(q)).map((m) => ({ key: `mod-${m.key}`, kind: "Page", module: m.key, path: m.path, title: m.title, sub: m.description }));
  for (const s of SOURCES) {
    const matched = s.rows(db).filter((r) => r.text.toLowerCase().includes(q)).slice(0, limitPerKind);
    hits.push(...matched.map((r) => ({ key: `${s.kind}-${r.id}`, kind: s.kind, module: s.module, path: s.path, id: r.id, title: r.title, sub: r.sub })));
  }
  return hits.slice(0, 40);
}
