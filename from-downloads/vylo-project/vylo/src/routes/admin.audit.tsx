import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { adminHead } from "@/lib/admin-meta";
import { MODULES } from "@/lib/vlyo/modules";
import { useActions, useDB } from "@/lib/vlyo/store";
import type { AuditLog } from "@/lib/vlyo/types";
import { fmtDateTime } from "@/lib/vlyo/format";
import { AdminCell, BarsChart, DataTable, DetailSheet, MiniStat, StatStrip, useRecordIntent, type Column } from "@/components/admin/kit";
import { PageHeader, Panel, StatusBadge, btnSoft } from "@/components/admin/ui";

export const Route = createFileRoute("/admin/audit")({
  head: () => adminHead("Audit logs", "Review VYLO administrator activity, affected records and before-and-after changes."),
  component: AuditPage,
});

function parseSnapshot(raw: string): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed !== null && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function displayValue(value: unknown): string {
  if (value === undefined) return "—";
  if (typeof value === "string") return value;
  return JSON.stringify(value, null, 2) ?? String(value);
}

function SnapshotDiff({ event }: { event: AuditLog }) {
  const before = parseSnapshot(event.before);
  const after = parseSnapshot(event.after);
  if (!before || !after) {
    return (
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <h3 className="mb-2 text-sm font-semibold">Previous values</h3>
          <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-border p-3 text-xs">
            {event.before || "No previous snapshot"}
          </pre>
        </div>
        <div>
          <h3 className="mb-2 text-sm font-semibold">Updated values</h3>
          <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-border p-3 text-xs">
            {event.after || "No updated snapshot"}
          </pre>
        </div>
      </div>
    );
  }
  const keys = Array.from(new Set([...Object.keys(before), ...Object.keys(after)])).sort();
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full min-w-[500px] text-left text-sm">
        <thead>
          <tr className="border-b border-border">
            <th className="p-3">Field</th>
            <th className="p-3">Previous values</th>
            <th className="p-3">Updated values</th>
          </tr>
        </thead>
        <tbody>
          {keys.map((key) => {
            const changed = JSON.stringify(before[key]) !== JSON.stringify(after[key]);
            return (
              <tr key={key} className={`border-b border-border ${changed ? "bg-muted/40" : ""}`}>
                <th className="p-3 align-top font-medium">
                  {key}
                  {changed && <span className="mt-1 block text-xs text-chart-3">Changed</span>}
                </th>
                <td className="max-w-xs p-3 align-top">
                  <pre className="whitespace-pre-wrap break-words text-xs">{displayValue(before[key])}</pre>
                </td>
                <td className="max-w-xs p-3 align-top">
                  <pre className="whitespace-pre-wrap break-words text-xs">{displayValue(after[key])}</pre>
                </td>
              </tr>
            );
          })}
          {!keys.length && (
            <tr>
              <td colSpan={3} className="p-3 text-muted-foreground">
                Both snapshots are empty.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function AuditPage() {
  const { auditLogs, admins } = useDB();
  const actions = useActions();
  const navigate = useNavigate();
  const [viewId, setViewId] = useState<string | null>(null);
  // The server and hydration render use the same deterministic fallback.
  // Client time is read only after hydration.
  const [clock, setClock] = useState<number | null>(null);
  useEffect(() => {
    setClock(Date.now());
    const timer = window.setInterval(() => setClock(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const anchor = clock ?? auditLogs.reduce((latest, event) => Math.max(latest, Date.parse(event.at) || 0), 0);
  const view = auditLogs.find((event) => event.id === viewId);
  const within = (event: AuditLog, days: number) => {
    const age = anchor - Date.parse(event.at);
    return age >= 0 && age <= days * 86_400_000;
  };
  const week = auditLogs.filter((event) => within(event, 7));
  const chartData = Array.from({ length: 14 }, (_, index) => {
    const date = new Date(anchor - (13 - index) * 86_400_000);
    const day = date.toISOString().slice(0, 10);
    return {
      day,
      events: auditLogs.filter((event) => event.at.slice(0, 10) === day).length,
    };
  });

  useRecordIntent("audit", {
    onOpen: setViewId,
    onCreate: () => toast.info("Audit events are generated by administrator actions and cannot be created manually."),
  });

  const moduleTitle = (key: string) => MODULES.find((module) => module.key === key)?.title ?? key;
  const columns: Column<AuditLog>[] = [
    { id: "at", header: "Timestamp", cell: (event) => fmtDateTime(event.at), sort: (event) => event.at, csv: (event) => event.at },
    {
      id: "admin",
      header: "Administrator",
      cell: (event) => <AdminCell adminId={event.adminId} />,
      csv: (event) => admins.find((admin) => admin.id === event.adminId)?.name ?? event.adminId,
    },
    { id: "action", header: "Action", cell: (event) => <StatusBadge value={event.action} />, sort: (event) => event.action },
    { id: "module", header: "Module", cell: (event) => moduleTitle(event.module), sort: (event) => moduleTitle(event.module) },
    {
      id: "record",
      header: "Affected record",
      cell: (event) => (
        <div>
          <p>{event.recordLabel || "—"}</p>
          <p className="font-mono text-xs text-muted-foreground">{event.recordId || "—"}</p>
        </div>
      ),
      csv: (event) => `${event.recordLabel} (${event.recordId})`,
    },
    { id: "summary", header: "Summary", cell: (event) => event.summary, csv: (event) => event.summary },
    { id: "ip", header: "IP", cell: (event) => <span className="font-mono text-xs">{event.ip || "—"}</span>, csv: (event) => event.ip },
  ];

  const target = view ? MODULES.find((module) => module.key === view.module) : undefined;

  return (
    <>
      <PageHeader title="Audit logs" sub="A read-only record of administrative changes across VYLO." />
      <StatStrip>
        <MiniStat label="Events · 24 hours" value={auditLogs.filter((event) => within(event, 1)).length} />
        <MiniStat label="Events · 7 days" value={week.length} />
        <MiniStat
          label="Unique admins · 7 days"
          value={new Set(week.filter((event) => event.adminId !== "system").map((event) => event.adminId)).size}
        />
        <MiniStat label="Deletions · 7 days" value={week.filter((event) => event.action === "delete").length} />
      </StatStrip>
      <div className="mb-6">
        <Panel title="Activity · last 14 days">
          <div className="p-5">
            <BarsChart data={chartData} x="day" series={[{ key: "events", label: "Events" }]} />
          </div>
        </Panel>
      </div>
      <DataTable
        rows={auditLogs}
        columns={columns}
        initialSort={{ id: "at", desc: true }}
        date={(event) => event.at}
        exportName="vylo-audit-trail"
        search={(event) =>
          `${event.summary} ${event.recordLabel} ${event.recordId} ${event.ip} ${moduleTitle(event.module)} ${admins.find((admin) => admin.id === event.adminId)?.name ?? event.adminId}`
        }
        filters={[
          {
            id: "admin",
            label: "Administrator",
            options: [{ value: "system", label: "System" }, ...admins.map((admin) => ({ value: admin.id, label: admin.name }))],
            get: (event) => event.adminId,
          },
          {
            id: "module",
            label: "Module",
            options: MODULES.map((module) => ({ value: module.key, label: module.title })),
            get: (event) => event.module,
          },
          {
            id: "action",
            label: "Action",
            options: ["create", "update", "delete", "status", "login", "export", "publish"].map((action) => ({
              value: action,
              label: action,
            })),
            get: (event) => event.action,
          },
        ]}
        tabs={[
          { value: "all", label: "All", filter: () => true },
          { value: "creates", label: "Creates", filter: (event) => event.action === "create" },
          { value: "updates", label: "Updates", filter: (event) => event.action === "update" },
          { value: "deletes", label: "Deletes", filter: (event) => event.action === "delete" },
          { value: "status", label: "Status changes", filter: (event) => event.action === "status" },
        ]}
        onRowClick={(event) => setViewId(event.id)}
        rowActions={[{ label: "View event", onSelect: (event) => setViewId(event.id) }]}
        empty={{ title: "No audit events match", description: "Change your filters or date range to review more activity." }}
      />
      <DetailSheet
        open={Boolean(view)}
        onOpenChange={(open) => {
          if (!open) setViewId(null);
        }}
        title={view?.summary ?? "Audit event"}
        subtitle={view ? `${moduleTitle(view.module)} · ${view.recordLabel || view.recordId}` : ""}
        wide
        actions={
          target && view ? (
            <button
              className={btnSoft}
              onClick={() => {
                actions.setIntent({ module: target.key, action: "open", id: view.recordId });
                void navigate({ to: target.path });
                toast.success(`Opening ${target.title}`);
              }}
            >
              Open module
            </button>
          ) : null
        }
      >
        {view && (
          <div className="space-y-6">
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="mb-1 text-muted-foreground">Actor</dt>
                <dd>
                  <AdminCell adminId={view.adminId} />
                </dd>
              </div>
              <div>
                <dt className="mb-1 text-muted-foreground">Timestamp</dt>
                <dd>{fmtDateTime(view.at)}</dd>
              </div>
              <div>
                <dt className="mb-1 text-muted-foreground">IP address</dt>
                <dd className="font-mono">{view.ip || "—"}</dd>
              </div>
              <div>
                <dt className="mb-1 text-muted-foreground">Action</dt>
                <dd>
                  <StatusBadge value={view.action} />
                </dd>
              </div>
              <div>
                <dt className="mb-1 text-muted-foreground">Record ID</dt>
                <dd className="break-all font-mono">{view.recordId || "—"}</dd>
              </div>
              <div>
                <dt className="mb-1 text-muted-foreground">Event ID</dt>
                <dd className="break-all font-mono">{view.id}</dd>
              </div>
            </dl>
            <SnapshotDiff event={view} />
          </div>
        )}
      </DetailSheet>
    </>
  );
}
