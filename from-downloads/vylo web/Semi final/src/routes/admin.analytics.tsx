import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Activity, Users, Download, IndianRupee } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Panel, StatCard, Segmented, btnSoft } from "@/components/admin/ui";
import { BarsChart, TrendChart, DonutChart, DataTable, useRecordIntent, type Column } from "@/components/admin/kit";
import { useDB, useActions } from "@/lib/vlyo/store";
import { EDITIONS } from "@/lib/vlyo/types";
import { NOW } from "@/lib/vlyo/seed";
import { inr, num } from "@/lib/vlyo/format";
import { exportCsv } from "@/lib/admin-csv";
import { adminHead } from "@/lib/admin-meta";
export const Route = createFileRoute("/admin/analytics")({
  head: () => adminHead("Analytics", "Explore VLYO growth, retention, downloads, revenue and ecosystem participation."),
  component: Page,
});
function Page() {
  const db = useDB(),
    actions = useActions();
  const [range, setRange] = useState("30"),
    [grain, setGrain] = useState("daily");
  useRecordIntent("analytics", {
    onOpen: () => {
      setRange("30");
      toast.info("Analytics overview opened");
    },
    onCreate: () => {
      setRange("30");
      toast.info("Choose a range and export daily metrics");
    },
  });
  const daily = db.dailyMetrics.filter((d) => Date.parse(d.date) >= NOW - (Number(range) - 1) * 86400000 && Date.parse(d.date) <= NOW);
  const groups = new Map<string, typeof daily>();
  daily.forEach((d) => {
    const date = new Date(d.date);
    if (grain === "weekly") date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
    const key = grain === "monthly" ? d.date.slice(0, 7) : date.toISOString().slice(0, 10);
    groups.set(key, [...(groups.get(key) ?? []), d]);
  });
  const data = [...groups].map(([date, ds]) => ({
    date,
    signups: ds.reduce((s, d) => s + d.signups, 0),
    cumulative: db.users.filter((u) => u.joinedAt.slice(0, 10) <= ds[ds.length - 1]!.date).length,
    dau: Math.round(ds.reduce((s, d) => s + d.dau, 0) / ds.length),
    wau: Math.round(ds.reduce((s, d) => s + d.dau * 2.1, 0) / ds.length),
    mau: Math.round(ds.reduce((s, d) => s + d.dau * 3.4, 0) / ds.length),
    windows: ds.reduce((s, d) => s + d.downloadsWindows, 0),
    android: ds.reduce((s, d) => s + d.downloadsAndroid, 0),
    revenue: ds.reduce((s, d) => s + d.revenue, 0),
    players: Math.round(ds.reduce((s, d) => s + d.activePlayers, 0) / ds.length),
  }));
  const start = daily[0]?.date ?? "",
    end = daily[daily.length - 1]?.date ?? "";
  const categories = new Map<string, number>();
  db.orders
    .filter((o) => o.status === "paid" && o.createdAt.slice(0, 10) >= start && o.createdAt.slice(0, 10) <= end)
    .forEach((o) => {
      const total = o.items.reduce((s, i) => s + i.qty * i.price, 0);
      o.items.forEach((i) => {
        const category = db.storeProducts.find((p) => p.id === i.productId)?.category ?? "Other";
        categories.set(category, (categories.get(category) ?? 0) + (total ? (o.amount * i.qty * i.price) / total : 0));
      });
    });
  const cohorts = [...new Set(db.users.map((u) => u.joinedAt.slice(0, 7)))]
    .sort()
    .slice(-6)
    .map((month) => ({ id: month, members: db.users.filter((u) => u.joinedAt.startsWith(month)) }));
  const cols: Column<(typeof cohorts)[number]>[] = [
    { id: "month", header: "Joined cohort", cell: (r) => r.id },
    { id: "size", header: "Users", cell: (r) => r.members.length },
    ...Array.from({ length: 6 }, (_, offset): Column<(typeof cohorts)[number]> => ({
      id: `m${offset}`,
      header: `Month ${offset}`,
      cell: (r) => {
        const base = new Date(`${r.id}-01T00:00:00Z`);
        base.setUTCMonth(base.getUTCMonth() + offset);
        const from = base.getTime(),
          to = from + 30 * 86400000;
        if (to > NOW) return <span className="text-muted-foreground">Not mature</span>;
        const value =
          (100 * r.members.filter((u) => Date.parse(u.lastActiveAt) >= from && Date.parse(u.lastActiveAt) < to).length) / r.members.length;
        return (
          <span className={`block rounded p-2 text-center ${value >= 50 ? "bg-chart-2/30" : value >= 20 ? "bg-chart-2/15" : "bg-muted"}`}>
            {value.toFixed(1)}%
          </span>
        );
      },
    })),
  ];
  const paid = db.users.filter((u) => u.edition === "Private" || u.edition === "Private+").length;
  const sum = (key: "signups" | "revenue" | "downloadsWindows" | "downloadsAndroid") => daily.reduce((s, d) => s + d[key], 0);
  return (
    <>
      <PageHeader
        title="Analytics"
        sub="VLYO ecosystem performance · snapshot distributions are current, trends follow the selected range."
        actions={
          <button
            className={btnSoft}
            onClick={() => {
              exportCsv(`vlyo-metrics-${range}d`, daily);
              actions.log({
                action: "export",
                module: "analytics",
                recordId: "",
                recordLabel: "Daily metrics",
                summary: `Exported ${daily.length} days of metrics`,
                before: "",
                after: "",
              });
              toast.success("Daily metrics exported");
            }}
          >
            Export CSV
          </button>
        }
      />
      <div className="mb-6 flex flex-wrap gap-3">
        <Segmented options={["7", "30", "90", "180"].map((value) => ({ value, label: `${value}d` }))} value={range} onChange={setRange} />
        <Segmented options={["daily", "weekly", "monthly"].map((value) => ({ value, label: value }))} value={grain} onChange={setGrain} />
      </div>
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="New users" value={num(sum("signups"))} icon={Users} />
        <StatCard label="Latest DAU" value={num(daily[daily.length - 1]?.dau ?? 0)} icon={Activity} />
        <StatCard label="Launcher downloads" value={num(sum("downloadsWindows") + sum("downloadsAndroid"))} icon={Download} />
        <StatCard label="Revenue" value={inr(sum("revenue"))} icon={IndianRupee} />
      </div>
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <Panel title="User growth">
          <TrendChart
            data={data}
            x="date"
            series={[
              { key: "signups", label: "Signups" },
              { key: "cumulative", label: "Cumulative users" },
            ]}
          />
        </Panel>
        <Panel
          title="Active users"
          sub="DAU observed; WAU = DAU × 2.1, MAU = DAU × 3.4. Estimates, not deduplicated uniques. Aggregated periods show daily averages."
        >
          <TrendChart
            data={data}
            x="date"
            series={[
              { key: "dau", label: "DAU" },
              { key: "wau", label: "WAU estimate" },
              { key: "mau", label: "MAU estimate" },
            ]}
          />
        </Panel>
        <div className="xl:col-span-2">
          <Panel
            title="Cohort retention proxy"
            sub="Joined-month cohorts. Share whose last recorded activity falls in each offset’s 30-day window. Last-activity snapshots cannot reconstruct historical retention."
          >
            <DataTable rows={cohorts} columns={cols} search={(r) => r.id} exportName="vlyo-retention" />
          </Panel>
        </div>
        <Panel title="Download analytics">
          <BarsChart
            data={data}
            x="date"
            series={[
              { key: "windows", label: "Windows" },
              { key: "android", label: "Android" },
            ]}
          />
        </Panel>
        <Panel
          title="Membership distribution"
          sub={`Paid conversion: ${((100 * paid) / (db.users.length || 1)).toFixed(1)}% · Lite & Studio free, Private ₹349/month, Private+ ₹799/month`}
        >
          <DonutChart data={EDITIONS.map((name) => ({ name, value: db.users.filter((u) => u.edition === name).length }))} />
        </Panel>
        <Panel title="Revenue trend">
          <TrendChart data={data} x="date" format={inr} series={[{ key: "revenue", label: "Revenue" }]} />
        </Panel>
        <Panel
          title="Paid order revenue by store category"
          sub="Order amount allocated proportionally to line-item value, including discounts."
        >
          <BarsChart
            data={[...categories].map(([name, value]) => ({ name, value }))}
            x="name"
            format={inr}
            series={[{ key: "value", label: "Revenue" }]}
          />
        </Panel>
        <Panel title="User platforms">
          <DonutChart data={["Windows", "Android"].map((name) => ({ name, value: db.users.filter((u) => u.platform === name).length }))} />
        </Panel>
        <Panel title="Device operating systems">
          <DonutChart
            data={[...new Set(db.devices.map((d) => d.os))].map((name) => ({
              name,
              value: db.devices.filter((d) => d.os === name).length,
            }))}
          />
        </Panel>
        <Panel title="Server occupancy">
          <BarsChart
            data={db.servers}
            x="name"
            series={[
              { key: "online", label: "Players online" },
              { key: "capacity", label: "Capacity" },
            ]}
          />
        </Panel>
        <Panel title="Active players trend">
          <TrendChart data={data} x="date" series={[{ key: "players", label: "Active players (daily average)" }]} />
        </Panel>
        <Panel title="Esports participation">
          <BarsChart
            data={db.esportsModes}
            x="name"
            series={[
              { key: "players", label: "Players" },
              { key: "matchesToday", label: "Matches today" },
            ]}
          />
        </Panel>
        <Panel title="Tournament registrations">
          <BarsChart
            data={db.tournaments.map((t) => ({
              name: t.name,
              registrations: t.registrations.length,
              approved: t.registrations.filter((r) => r.status === "approved").length,
            }))}
            x="name"
            series={[
              { key: "registrations", label: "Registrations" },
              { key: "approved", label: "Approved" },
            ]}
          />
        </Panel>
      </div>
    </>
  );
}
