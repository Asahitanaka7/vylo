import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader, Panel, btnPrimary, btnSoft, inputCls } from "@/components/admin/ui";
import { DataTable, FormModal, MiniStat, StatStrip, opts, useConfirm, useRecordIntent, type Column } from "@/components/admin/kit";
import { useDB, useActions, newId, type DB } from "@/lib/vlyo/store";
import { NOW } from "@/lib/vlyo/seed";
import { EDITIONS, type SavedReport } from "@/lib/vlyo/types";
import { exportCsv } from "@/lib/admin-csv";
import { adminHead } from "@/lib/admin-meta";
export const Route = createFileRoute("/admin/reports")({
  head: () => adminHead("Reports", "Build and save VLYO operational reports with CSV exports and schedule preferences."),
  component: Page,
});
const TYPES: SavedReport["type"][] = ["Users", "Revenue", "Downloads", "Memberships", "Servers", "Esports"];
type Row = { id: string } & Record<string, string | number>;
function compute(db: DB, type: SavedReport["type"], from: string, to: string): Row[] {
  const inside = (s: string) => s.slice(0, 10) >= from && s.slice(0, 10) <= to;
  const days: string[] = [];
  for (let d = Date.parse(from); d <= Date.parse(to); d += 86400000) days.push(new Date(d).toISOString().slice(0, 10));
  if (type === "Users")
    return days.map((date) => {
      const d = db.dailyMetrics.find((m) => m.date === date);
      return { id: date, date, signups: d?.signups ?? 0, active: d?.dau ?? 0 };
    });
  if (type === "Revenue")
    return days.map((date) => {
      const os = db.orders.filter((o) => o.createdAt.startsWith(date));
      return {
        id: date,
        date,
        orders: os.length,
        paid: os.filter((o) => o.status === "paid").length,
        refunded: os.filter((o) => o.status === "refunded").length,
        revenue: os.filter((o) => o.status === "paid").reduce((s, o) => s + o.amount, 0),
      };
    });
  if (type === "Downloads")
    return [
      ...db.releases
        .filter((r) => inside(r.releasedAt))
        .map((r) => ({ id: r.id, kind: "Release lifetime total", label: `${r.platform} ${r.version}`, downloads: r.downloads })),
      ...db.dailyMetrics
        .filter((d) => inside(d.date))
        .map((d) => ({ id: d.date, kind: "Daily downloads", label: d.date, downloads: d.downloadsWindows + d.downloadsAndroid })),
    ];
  if (type === "Memberships")
    return EDITIONS.map((edition) => {
      const subs = db.subscriptions.filter((s) => s.edition === edition && s.startedAt.slice(0, 10) <= to);
      return {
        id: edition,
        edition,
        active: subs.filter((s) => s.status === "active").length,
        expired: subs.filter((s) => s.status === "expired").length,
        cancelled: subs.filter((s) => s.status === "cancelled").length,
        MRR: subs.filter((s) => s.status === "active").reduce((n, s) => n + s.price, 0),
      };
    });
  if (type === "Servers")
    return db.servers.map((s) => ({
      id: s.id,
      name: s.name,
      status: s.status,
      online: s.online,
      capacity: s.capacity,
      uptime: s.uptime,
      cpu: s.cpu,
      ram: s.ram,
    }));
  return [
    ...db.esportsModes.map((m) => ({
      id: m.id,
      name: m.name,
      players: m.players,
      matches: m.matchesToday,
      rankedPlayers: new Set(db.rankings.filter((r) => r.modeId === m.id).map((r) => r.userId)).size,
      registrations: 0,
    })),
    ...db.tournaments
      .filter((t) => inside(t.startAt))
      .map((t) => ({
        id: t.id,
        name: t.name,
        players: 0,
        matches: t.matches.length,
        rankedPlayers: 0,
        registrations: t.registrations.length,
      })),
  ];
}
function Page() {
  const db = useDB(),
    actions = useActions(),
    confirm = useConfirm();
  const [type, setType] = useState<SavedReport["type"]>("Users"),
    [from, setFrom] = useState(new Date(NOW - 29 * 86400000).toISOString().slice(0, 10)),
    [to, setTo] = useState(new Date(NOW).toISOString().slice(0, 10));
  const [preview, setPreview] = useState<{ type: SavedReport["type"]; from: string; to: string; rows: Row[] } | null>(null),
    [editing, setEditing] = useState<{ id: string | null; name: string; schedule: SavedReport["schedule"] } | null>(null);
  const generate = (t = type, f = from, e = to) => {
    if (!f || !e || f > e || Date.parse(e) - Date.parse(f) > 366 * 86400000) {
      toast.error("Choose a valid range of up to 367 days");
      return;
    }
    const rows = compute(db, t, f, e);
    setPreview({ type: t, from: f, to: e, rows });
    actions.log({
      action: "create",
      module: "reports",
      recordId: "",
      recordLabel: t,
      summary: `Generated ${t} report (${f} – ${e})`,
      before: "",
      after: "",
    });
    toast.success("Report generated");
  };
  const download = (t: SavedReport["type"], f: string, e: string) => {
    exportCsv(`vlyo-${t}-${f}-${e}`, compute(db, t, f, e));
    actions.log({
      action: "export",
      module: "reports",
      recordId: "",
      recordLabel: t,
      summary: "Downloaded report CSV",
      before: "",
      after: "",
    });
    toast.success("Report downloaded");
  };
  useRecordIntent("reports", {
    onOpen: (id) => {
      const r = db.savedReports.find((r) => r.id === id);
      if (r) generate(r.type, r.from.slice(0, 10), r.to.slice(0, 10));
    },
    onCreate: () => setEditing({ id: null, name: "VLYO report", schedule: "none" }),
  });
  const columns: Column<SavedReport>[] = [
    { id: "name", header: "Report", cell: (r) => r.name, sort: (r) => r.name },
    { id: "type", header: "Type", cell: (r) => r.type },
    { id: "range", header: "Date range", cell: (r) => `${r.from.slice(0, 10)} → ${r.to.slice(0, 10)}` },
    { id: "schedule", header: "Schedule preference", cell: (r) => r.schedule },
    { id: "rows", header: "Rows", cell: (r) => r.rows },
  ];
  return (
    <>
      <PageHeader
        title="Reports"
        sub="Generate operational exports. Schedules are saved preferences only; nothing runs automatically in this preview."
      />
      <StatStrip>
        <MiniStat label="Saved reports" value={db.savedReports.length} />
        <MiniStat label="Scheduled preferences" value={db.savedReports.filter((r) => r.schedule !== "none").length} />
        <MiniStat label="Preview rows" value={preview?.rows.length ?? 0} />
      </StatStrip>
      <Panel
        title="Report builder"
        sub="Servers and esports mode metrics are current snapshots. Membership status is current for subscriptions started by the end date. Release downloads are lifetime counts, not range-attributed."
      >
        <div className="flex flex-wrap items-end gap-3 p-5">
          <label>
            Report type
            <select className={inputCls} value={type} onChange={(e) => setType(e.target.value as SavedReport["type"])}>
              {TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label>
            From
            <input aria-label="From date" className={inputCls} type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label>
            To
            <input aria-label="To date" className={inputCls} type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
          {[7, 30, 90].map((n) => (
            <button
              key={n}
              className={btnSoft}
              onClick={() => {
                setFrom(new Date(NOW - (n - 1) * 86400000).toISOString().slice(0, 10));
                setTo(new Date(NOW).toISOString().slice(0, 10));
              }}
            >
              {n} days
            </button>
          ))}
          <button className={btnPrimary} onClick={() => generate()}>
            Generate
          </button>
        </div>
      </Panel>
      {preview && (
        <div className="my-5">
          <DataTable
            title={`${preview.type} · ${preview.from} → ${preview.to}`}
            rows={preview.rows}
            columns={[...new Set(preview.rows.flatMap(Object.keys))]
              .filter((k) => k !== "id")
              .map((k) => ({ id: k, header: k, cell: (r: Row) => r[k] ?? "—", csv: (r: Row) => r[k] ?? "" }))}
            search={(r) => Object.values(r).join(" ")}
            toolbar={
              <>
                <button className={btnSoft} onClick={() => download(preview.type, preview.from, preview.to)}>
                  Download CSV
                </button>
                <button className={btnPrimary} onClick={() => setEditing({ id: null, name: `${preview.type} report`, schedule: "none" })}>
                  Save report
                </button>
              </>
            }
          />
        </div>
      )}
      <div className="mt-5">
        <DataTable
          rows={db.savedReports}
          columns={columns}
          exportName="vlyo-saved-reports"
          search={(r) => `${r.name} ${r.type}`}
          tabs={[
            { value: "all", label: "All", filter: () => true },
            ...TYPES.map((t) => ({ value: t, label: t, filter: (r: SavedReport) => r.type === t })),
          ]}
          onRowClick={(r) => generate(r.type, r.from.slice(0, 10), r.to.slice(0, 10))}
          rowActions={[
            { label: "Run", onSelect: (r) => generate(r.type, r.from.slice(0, 10), r.to.slice(0, 10)) },
            { label: "Download CSV", onSelect: (r) => download(r.type, r.from.slice(0, 10), r.to.slice(0, 10)) },
            { label: "Edit", onSelect: (r) => setEditing({ id: r.id, name: r.name, schedule: r.schedule }) },
            {
              label: "Delete",
              destructive: true,
              onSelect: (r) =>
                confirm({
                  title: "Delete saved report?",
                  destructive: true,
                  onConfirm: () => {
                    actions.remove("savedReports", r.id);
                    toast.success("Report deleted");
                  },
                }),
            },
          ]}
        />
      </div>
      {editing && (
        <FormModal
          open
          onOpenChange={(o) => {
            if (!o) setEditing(null);
          }}
          title={editing.id ? "Edit report" : "Save report"}
          initial={editing}
          fields={[
            { name: "name", label: "Report name", required: true },
            {
              name: "schedule",
              label: "Schedule preference",
              type: "select",
              required: true,
              options: opts(["none", "daily", "weekly", "monthly"]),
            },
          ]}
          onSubmit={(v) => {
            if (!editing.id && !preview) return "Generate a report before saving";
            if (editing.id) actions.update("savedReports", editing.id, { name: v.name.trim(), schedule: v.schedule });
            else if (preview)
              actions.create("savedReports", {
                id: newId("RPT"),
                name: v.name.trim(),
                schedule: v.schedule,
                type: preview.type,
                from: preview.from,
                to: preview.to,
                rows: preview.rows.length,
                createdAt: new Date().toISOString(),
                createdBy: db.currentAdminId,
              });
            toast.success("Report saved");
            setEditing(null);
           return undefined; }}
        />
      )}
    </>
  );
}
