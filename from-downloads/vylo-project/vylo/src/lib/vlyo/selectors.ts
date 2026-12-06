// Derived numbers shared by the dashboard, analytics and reports.
import type { DB } from "./store";
import { NOW } from "./seed";
import type { DailyMetric, Edition } from "./types";
import { EDITIONS } from "./types";

const DAY = 86_400_000;
export const within = (iso: string, days: number) => Boolean(iso) && NOW - new Date(iso).getTime() <= days * DAY && new Date(iso).getTime() <= NOW + DAY;

export function ecosystemKpis(db: DB) {
  const paidOrders = db.orders.filter((o) => o.status === "paid");
  const revenue = paidOrders.reduce((s, o) => s + o.amount, 0);
  const revenue30 = paidOrders.filter((o) => within(o.createdAt, 30)).reduce((s, o) => s + o.amount, 0);
  const revenuePrev30 = paidOrders.filter((o) => !within(o.createdAt, 30) && within(o.createdAt, 60)).reduce((s, o) => s + o.amount, 0);
  const downloads = db.releases.reduce((s, r) => s + r.downloads, 0);
  const activeUsers = db.users.filter((u) => u.status === "active" && within(u.lastActiveAt, 30)).length;
  const newUsers30 = db.users.filter((u) => within(u.joinedAt, 30)).length;
  const newUsersPrev30 = db.users.filter((u) => !within(u.joinedAt, 30) && within(u.joinedAt, 60)).length;
  const activePlayers = db.servers.reduce((s, x) => s + x.online, 0);
  const activeSubs = db.subscriptions.filter((s) => s.price > 0 && (s.status === "active" || s.status === "trial" || s.status === "past_due")).length;
  const activeServers = db.servers.filter((s) => s.status === "online" || s.status === "degraded").length;
  const openTickets = db.tickets.filter((t) => t.status === "open" || t.status === "in_progress" || t.status === "pending").length;
  const change = (a: number, b: number) => (b ? Math.round(((a - b) / b) * 1000) / 10 : 0);
  return {
    totalUsers: db.users.length, activeUsers, newUsers30, usersDelta: change(newUsers30, newUsersPrev30),
    downloads, activePlayers, revenue, revenue30, revenueDelta: change(revenue30, revenuePrev30),
    activeSubs, activeServers, totalServers: db.servers.length, openTickets,
    mrr: db.subscriptions.filter((s) => s.status === "active").reduce((s, x) => s + x.price, 0),
  };
}

export function editionSplit(db: DB): { name: Edition; value: number }[] {
  return EDITIONS.map((e) => ({ name: e, value: db.users.filter((u) => u.edition === e).length }));
}

/** Aggregate the 180-day series into daily / weekly / monthly buckets for charts. */
export function bucketMetrics(series: DailyMetric[], days: number, bucket: "day" | "week" | "month" = "day") {
  const slice = series.slice(-days);
  if (bucket === "day") return slice.map((d) => ({ ...d, label: d.date.slice(5), downloads: d.downloadsWindows + d.downloadsAndroid }));
  const groups = new Map<string, DailyMetric[]>();
  slice.forEach((d, i) => {
    const key = bucket === "month" ? d.date.slice(0, 7) : `W${Math.floor(i / 7) + 1}`;
    groups.set(key, [...(groups.get(key) ?? []), d]);
  });
  return [...groups.entries()].map(([label, list]) => {
    const sum = (k: keyof DailyMetric) => list.reduce((s, d) => s + Number(d[k]), 0);
    const avg = (k: keyof DailyMetric) => Math.round(sum(k) / list.length);
    return { label, date: list[0]!.date, signups: sum("signups"), dau: avg("dau"), downloadsWindows: sum("downloadsWindows"), downloadsAndroid: sum("downloadsAndroid"), downloads: sum("downloadsWindows") + sum("downloadsAndroid"), revenue: sum("revenue"), activePlayers: avg("activePlayers"), matches: sum("matches") };
  });
}
