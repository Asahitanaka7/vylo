import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, type ReactNode } from "react";
import {
  Activity,
  ArrowRight,
  Crown,
  Download,
  Flag,
  IndianRupee,
  LifeBuoy,
  Megaphone,
  PackagePlus,
  Server,
  ServerCog,
  UserPlus,
  Users,
  Gamepad2,
} from "lucide-react";
import { PageHeader, Panel, StatCard, StatusBadge, Avatar, btnPrimary, btnSoft } from "@/components/admin/ui";
import { TrendChart, BarsChart, DonutChart, useAdminName, Meter } from "@/components/admin/kit";
import { useActions, useDB } from "@/lib/vlyo/store";
import { ecosystemKpis, editionSplit, bucketMetrics } from "@/lib/vlyo/selectors";
import { compact, inr, num, ago } from "@/lib/vlyo/format";
import { moduleByKey, type AdminPath } from "@/lib/vlyo/modules";
import { adminHead } from "@/lib/admin-meta";

export const Route = createFileRoute("/admin/")({
  head: () => adminHead("Dashboard", "Live overview of VLYO users, downloads, revenue, subscriptions, servers and support."),
  component: Dashboard,
});

const QUICK: { label: string; module: string; path: AdminPath; icon: typeof Users }[] = [
  { label: "New release", module: "releases", path: "/admin/releases", icon: PackagePlus },
  { label: "Add user", module: "users", path: "/admin/users", icon: UserPlus },
  { label: "Announcement", module: "news", path: "/admin/news", icon: Megaphone },
  { label: "Tournament", module: "tournaments", path: "/admin/tournaments", icon: Flag },
  { label: "Add server", module: "servers", path: "/admin/servers", icon: ServerCog },
  { label: "Support inbox", module: "support", path: "/admin/support", icon: LifeBuoy },
];

function Dashboard() {
  const db = useDB();
  const { setIntent } = useActions();
  const navigate = useNavigate();
  const adminName = useAdminName();
  const k = useMemo(() => ecosystemKpis(db), [db]);
  const series = useMemo(() => bucketMetrics(db.dailyMetrics, 84, "week"), [db.dailyMetrics]);
  const editions = useMemo(() => editionSplit(db), [db]);
  const me = db.admins.find((a) => a.id === db.currentAdminId);
  const platform = useMemo(() => {
    const win = db.releases.filter((r) => r.platform === "Windows").reduce((s, r) => s + r.downloads, 0);
    const and = db.releases.filter((r) => r.platform === "Android").reduce((s, r) => s + r.downloads, 0);
    return [
      { name: "Windows", value: win },
      { name: "Android", value: and },
    ];
  }, [db.releases]);

  const quick = (q: (typeof QUICK)[number]) => {
    if (q.module !== "support") setIntent({ module: q.module, action: "create" });
    navigate({ to: q.path });
  };

  const stats = [
    { label: "Registered users", value: num(k.totalUsers), delta: k.usersDelta, icon: Users, hint: `${k.newUsers30} new in 30 days` },
    {
      label: "Active users (30d)",
      value: num(k.activeUsers),
      icon: Activity,
      hint: `${Math.round((k.activeUsers / Math.max(1, k.totalUsers)) * 100)}% of all accounts`,
    },
    { label: "Total downloads", value: compact(k.downloads), icon: Download, hint: "All published builds" },
    { label: "Active players", value: num(k.activePlayers), icon: Gamepad2, hint: `Across ${k.activeServers} live servers` },
    { label: "Revenue (30d)", value: inr(k.revenue30), delta: k.revenueDelta, icon: IndianRupee },
    { label: "Active subscriptions", value: num(k.activeSubs), icon: Crown, hint: `${inr(k.mrr)} monthly recurring` },
    {
      label: "Active servers",
      value: `${k.activeServers}/${k.totalServers}`,
      icon: Server,
      hint: `${db.servers.filter((s) => s.status === "maintenance").length} in maintenance`,
    },
    {
      label: "Open tickets",
      value: num(k.openTickets),
      icon: LifeBuoy,
      hint: `${db.tickets.filter((t) => t.priority === "urgent" && t.status !== "resolved" && t.status !== "closed").length} urgent`,
    },
  ];

  const hour = 15; // sample clock: 15:00 IST
  return (
    <>
      <PageHeader
        title={`Good ${hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening"}, ${me?.name.split(" ")[0] ?? "there"}`}
        sub="Here's what's happening across the VLYO ecosystem today."
        actions={
          <>
            <Button onClick={() => quick(QUICK[2]!)} className={btnSoft}>
              <Megaphone className="h-4 w-4" />
              New announcement
            </Button>
            <Button onClick={() => quick(QUICK[0]!)} className={btnPrimary}>
              <PackagePlus className="h-4 w-4" />
              New release
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <StatCard key={s.label} {...s} />
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Panel title="User registrations" sub="Weekly sign-ups · last 12 weeks" className="min-w-0 xl:col-span-2">
          <div className="p-4">
            <TrendChart data={series} x="label" series={[{ key: "signups", label: "Sign-ups" }]} />
          </div>
        </Panel>
        <Panel title="Membership distribution" sub="Users by edition">
          <div className="p-5">
            <DonutChart data={editions} format={(n) => `${num(n)} users`} />
          </div>
        </Panel>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Panel title="Download analytics" sub="Weekly downloads by platform" className="min-w-0 xl:col-span-2">
          <div className="p-4">
            <BarsChart
              data={series}
              x="label"
              stacked
              series={[
                { key: "downloadsWindows", label: "Windows" },
                { key: "downloadsAndroid", label: "Android" },
              ]}
            />
          </div>
        </Panel>
        <Panel title="Platform split" sub="Lifetime downloads">
          <div className="p-5">
            <DonutChart data={platform} format={(n) => num(n)} />
          </div>
        </Panel>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Panel
          title="Revenue"
          sub="Weekly store and membership revenue"
          className="min-w-0 xl:col-span-2"
          action={
            <Link to="/admin/payments" className="inline-flex items-center gap-1 text-xs text-brand-2">
              Payments <ArrowRight className="h-3 w-3" />
            </Link>
          }
        >
          <div className="p-4">
            <TrendChart data={series} x="label" series={[{ key: "revenue", label: "Revenue" }]} format={(n) => `₹${compact(n)}`} />
          </div>
        </Panel>
        <Panel title="Quick actions">
          <div className="grid grid-cols-2 gap-3 p-4">
            {QUICK.map((q) => (
              <button
                key={q.label}
                onClick={() => quick(q)}
                className="flex flex-col items-start gap-3 rounded-xl border border-border bg-surface/50 p-4 text-left text-sm transition-colors hover:border-brand-2/40 hover:bg-brand-2/10"
              >
                <span className="grid h-9 w-9 place-items-center rounded-[11px] icon-chip">
                  <q.icon className="h-4 w-4" strokeWidth={1.7} />
                </span>
                {q.label}
              </button>
            ))}
          </div>
        </Panel>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Panel
          title="Recent activity"
          sub="Latest admin and system events"
          className="xl:col-span-2"
          action={
            <Link to="/admin/audit" className="inline-flex items-center gap-1 text-xs text-brand-2">
              Audit logs <ArrowRight className="h-3 w-3" />
            </Link>
          }
        >
          <ul className="divide-y divide-border">
            {db.auditLogs.slice(0, 8).map((a) => {
              const mod = moduleByKey(a.module);
              return (
                <li key={a.id} className="flex items-start gap-3 px-5 py-3.5 text-sm">
                  <Avatar name={adminName(a.adminId)} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate">
                      <span className="font-medium">{adminName(a.adminId)}</span>{" "}
                      <span className="text-muted-foreground">{a.summary.charAt(0).toLowerCase() + a.summary.slice(1)}</span> ·{" "}
                      {a.recordLabel}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {mod?.title ?? a.module} · {ago(a.at)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </Panel>
        <div className="grid gap-6">
          <Panel
            title="Servers"
            action={
              <Link to="/admin/servers" className="text-xs text-brand-2">
                Manage
              </Link>
            }
          >
            <ul className="divide-y divide-border">
              {db.servers.slice(0, 5).map((s) => (
                <li key={s.id} className="flex items-center gap-3 px-5 py-3 text-sm">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{s.name}</span>
                    <span className="block w-28 pt-1">
                      <Meter value={s.online} max={s.capacity} />
                    </span>
                  </span>
                  <span className="text-xs tabular-nums text-muted-foreground">{num(s.online)}</span>
                  <StatusBadge value={s.status} />
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title="Needs attention">
            <ul className="divide-y divide-border text-sm">
              <AttentionRow
                to="/admin/support"
                label="Urgent support tickets"
                value={db.tickets.filter((t) => t.priority === "urgent" && !["resolved", "closed"].includes(t.status)).length}
              />
              <AttentionRow
                to="/admin/moderation"
                label="Open moderation reports"
                value={db.modCases.filter((m) => m.status === "open").length}
              />
              <AttentionRow to="/admin/bans" label="Pending ban appeals" value={db.appeals.filter((a) => a.status === "pending").length} />
              <AttentionRow
                to="/admin/payments"
                label="Failed payments (7d)"
                value={
                  db.payments.filter(
                    (p) => p.status === "failed" && Date.parse(p.createdAt) > Date.parse(db.dailyMetrics[db.dailyMetrics.length - 8]!.date),
                  ).length
                }
              />
              <AttentionRow to="/admin/status" label="Open system alerts" value={db.alerts.filter((a) => a.status === "open").length} />
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}

function AttentionRow({ to, label, value }: { to: AdminPath; label: string; value: number }) {
  return (
    <li>
      <Link to={to} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-foreground/[0.03]">
        <span className="text-muted-foreground">{label}</span>
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${value ? "bg-brand-2/15 text-brand-2" : "bg-muted text-muted-foreground"}`}
        >
          {value}
        </span>
      </Link>
    </li>
  );
}

function Button({ className, onClick, children }: { className: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className={className} onClick={onClick}>
      {children}
    </button>
  );
}
