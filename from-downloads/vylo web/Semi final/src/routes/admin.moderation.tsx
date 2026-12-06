import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader, Panel, StatusBadge, btnPrimary, btnSoft, inputCls } from "@/components/admin/ui";
import {
  DataTable,
  DetailSheet,
  FormModal,
  KeyValues,
  Timeline,
  UserCell,
  AdminCell,
  MiniStat,
  StatStrip,
  opts,
  useConfirm,
  useRecordIntent,
  type Column,
  type FieldDef,
} from "@/components/admin/kit";
import { useDB, useActions, newId } from "@/lib/vlyo/store";
import { type ModCase } from "@/lib/vlyo/types";
import { fmtDateTime } from "@/lib/vlyo/format";
import { adminHead } from "@/lib/admin-meta";
export const Route = createFileRoute("/admin/moderation")({
  head: () => adminHead("Moderation", "Review community reports, issue warnings and mutes, and track VLYO moderator activity."),
  component: Page,
});
type Values = Pick<ModCase, "targetUserId" | "reason" | "content" | "source" | "severity">;
const blank: Values = { targetUserId: "", reason: "", content: "", source: "Community", severity: "medium" };
function Page() {
  const db = useDB(),
    actions = useActions(),
    confirm = useConfirm();
  const [viewId, setViewId] = useState<string | null>(null),
    [creating, setCreating] = useState(false),
    [duration, setDuration] = useState("24"),
    [banDays, setBanDays] = useState("7");
  const view = db.modCases.find((c) => c.id === viewId),
    user = db.users.find((u) => u.id === view?.targetUserId);
  const moderators = db.admins.filter((a) => a.status === "active" && ["role-mod", "role-admin", "role-super"].includes(a.roleId));
  useRecordIntent("moderation", { onOpen: setViewId, onCreate: () => setCreating(true) });
  const status = (c: ModCase, s: ModCase["status"], note = "") => {
    actions.update(
      "modCases",
      c.id,
      {
        status: s,
        resolvedAt: s === "resolved" || s === "dismissed" ? new Date().toISOString() : "",
        moderatorId: c.moderatorId || db.currentAdminId,
      },
      { summary: `${s}: ${note || c.reason}` },
    );
  };
  const change = (c: ModCase, s: ModCase["status"]) =>
    confirm({
      title: `Mark ${c.id} ${s}?`,
      ...(s === "dismissed" ? { input: { label: "Dismissal note", required: true } } : {}),
      onConfirm: (note) => {
        status(c, s, note);
        toast.success(`Case ${s}`);
      },
    });
  const assign = (rows: ModCase[], id: string) =>
    confirm({
      title: `Assign ${rows.length} case(s)?`,
      onConfirm: () => {
        actions.updateMany(
          "modCases",
          rows.map((c) => c.id),
          { moderatorId: id },
        );
        toast.success("Cases assigned");
      },
    });
  const sanction = (c: ModCase, kind: "warning" | "mute" | "temporary" | "permanent") =>
    confirm({
      title: `Issue ${kind} to this user?`,
      destructive: kind === "temporary" || kind === "permanent",
      input: { label: "Decision reason", initial: c.reason, required: true },
      onConfirm: (reason) => {
        if (!db.users.some((u) => u.id === c.targetUserId)) {
          toast.error("Target user no longer exists");
          return;
        }
        const now = new Date().toISOString();
        if (kind === "warning" || kind === "mute") {
          actions.create("modCases", {
            ...c,
            id: newId("MOD"),
            type: kind,
            reason,
            status: "resolved",
            moderatorId: db.currentAdminId,
            durationHours: kind === "mute" ? Number(duration) : 0,
            createdAt: now,
            resolvedAt: now,
            reporterUserId: "",
          });
        } else {
          actions.create("bans", {
            id: newId("BAN"),
            userId: c.targetUserId,
            type: kind,
            reason,
            evidence: c.content,
            durationDays: kind === "temporary" ? Number(banDays) : 0,
            issuedBy: db.currentAdminId,
            startedAt: now,
            expiresAt: kind === "temporary" ? new Date(Date.now() + Number(banDays) * 86400000).toISOString() : "",
            status: "active",
            liftedAt: "",
            liftReason: "",
          });
          actions.update("users", c.targetUserId, { status: "banned" });
        }
        status(c, "resolved", `Issued ${kind}: ${reason}`);
        toast.success(`${kind} issued; case resolved`);
      },
    });
  const fields: FieldDef<Values>[] = [
    {
      name: "targetUserId",
      label: "Reported user",
      type: "select",
      required: true,
      options: db.users.map((u) => ({ value: u.id, label: `${u.name} · ${u.id}` })),
    },
    {
      name: "source",
      label: "Source",
      type: "select",
      required: true,
      options: opts(["Chat", "Server", "Community", "Profile", "Esports match", "Automod"]),
    },
    { name: "severity", label: "Severity", type: "select", required: true, options: opts(["low", "medium", "high", "critical"]) },
    { name: "reason", label: "Reason", required: true },
    { name: "content", label: "Reported content / evidence", type: "textarea", required: true },
  ];
  const columns: Column<ModCase>[] = [
    { id: "id", header: "Case ID", cell: (c) => c.id },
    { id: "user", header: "Target", cell: (c) => <UserCell userId={c.targetUserId} /> },
    { id: "type", header: "Type", cell: (c) => <StatusBadge value={c.type} /> },
    { id: "reason", header: "Reason", cell: (c) => c.reason },
    { id: "source", header: "Source", cell: (c) => c.source },
    { id: "severity", header: "Severity", cell: (c) => <StatusBadge value={c.severity} /> },
    { id: "status", header: "Status", cell: (c) => <StatusBadge value={c.status} /> },
    { id: "moderator", header: "Assigned moderator", cell: (c) => <AdminCell adminId={c.moderatorId} /> },
    { id: "created", header: "Created", cell: (c) => fmtDateTime(c.createdAt), sort: (c) => c.createdAt },
  ];
  return (
    <>
      <PageHeader
        title="Moderation"
        sub="Keep VLYO chat, Global SMP and ranked esports fair and welcoming."
        actions={
          <button className={btnPrimary} onClick={() => setCreating(true)}>
            Create report
          </button>
        }
      />
      <StatStrip>
        {["open", "in_review", "resolved", "dismissed"].map((s) => (
          <MiniStat key={s} label={s.replaceAll("_", " ")} value={db.modCases.filter((c) => c.status === s).length} />
        ))}
      </StatStrip>
      <DataTable
        rows={db.modCases}
        columns={columns}
        search={(c) => `${c.id} ${c.reason} ${c.targetUserId} ${db.users.find((u) => u.id === c.targetUserId)?.name ?? ""}`}
        exportName="vlyo-moderation"
        tabs={[
          { value: "queue", label: "Queue", filter: (c) => c.type === "report" && (c.status === "open" || c.status === "in_review") },
          { value: "all", label: "All reports", filter: () => true },
          { value: "warnings", label: "Warnings", filter: (c) => c.type === "warning" },
          { value: "mutes", label: "Mutes", filter: (c) => c.type === "mute" },
          { value: "done", label: "Resolved / dismissed", filter: (c) => c.status === "resolved" || c.status === "dismissed" },
        ]}
        onRowClick={(c) => setViewId(c.id)}
        rowActions={[
          { label: "View", onSelect: (c) => setViewId(c.id) },
          { label: "Assign to me", onSelect: (c) => assign([c], db.currentAdminId) },
          { label: "Start review", hidden: (c) => c.status !== "open", onSelect: (c) => change(c, "in_review") },
          { label: "Dismiss", hidden: (c) => c.status === "resolved" || c.status === "dismissed", onSelect: (c) => change(c, "dismissed") },
        ]}
        bulkActions={[
          { label: "Assign to me", onRun: (rows) => assign(rows, db.currentAdminId) },
          {
            label: "Dismiss",
            destructive: true,
            onRun: (rows) =>
              confirm({
                title: `Dismiss ${rows.length} cases?`,
                input: { label: "Dismissal note", required: true },
                onConfirm: (note) => {
                  rows.forEach((c) => status(c, "dismissed", note));
                  toast.success("Selected cases dismissed");
                },
              }),
          },
        ]}
      />
      <div className="mt-6">
        <Panel title="Moderator activity">
          <DataTable
            rows={db.admins.filter((a) => ["role-mod", "role-admin", "role-super"].includes(a.roleId))}
            columns={[
              { id: "name", header: "Moderator", cell: (a) => <AdminCell adminId={a.id} /> },
              {
                id: "resolved",
                header: "Resolved cases",
                cell: (a) => db.modCases.filter((c) => c.moderatorId === a.id && c.status === "resolved").length,
              },
            ]}
            search={(a) => a.name}
          />
          <div className="p-5">
            <Timeline
              items={db.auditLogs
                .filter((l) => l.module === "moderation" || l.module === "bans")
                .slice(0, 12)
                .map((l) => ({ id: l.id, title: l.summary, at: l.at, body: db.admins.find((a) => a.id === l.adminId)?.name ?? l.adminId }))}
            />
          </div>
        </Panel>
      </div>
      <DetailSheet
        wide
        open={Boolean(view)}
        onOpenChange={(o) => {
          if (!o) setViewId(null);
        }}
        title={view?.id ?? "Moderation case"}
        badges={view && <StatusBadge value={view.status} />}
        actions={
          view && (
            <>
              <button className={btnSoft} onClick={() => assign([view], db.currentAdminId)}>
                Assign to me
              </button>
              <label>
                Moderator
                <select
                  aria-label="Assign moderator"
                  className={inputCls}
                  value={view.moderatorId}
                  onChange={(e) => assign([view], e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {moderators.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </label>
              {(view.status === "open" || view.status === "in_review") && (
                <>
                  <button className={btnSoft} onClick={() => change(view, "in_review")}>
                    Start review
                  </button>
                  <button className={btnSoft} onClick={() => sanction(view, "warning")}>
                    Warn
                  </button>
                  <label>
                    Mute hours
                    <select className={inputCls} value={duration} onChange={(e) => setDuration(e.target.value)}>
                      {["1", "6", "24", "72", "168"].map((d) => (
                        <option key={d}>{d}</option>
                      ))}
                    </select>
                  </label>
                  <button className={btnSoft} onClick={() => sanction(view, "mute")}>
                    Mute
                  </button>
                  <label>
                    Ban days
                    <select className={inputCls} value={banDays} onChange={(e) => setBanDays(e.target.value)}>
                      {["1", "7", "14", "30", "90"].map((d) => (
                        <option key={d}>{d}</option>
                      ))}
                    </select>
                  </label>
                  <button className={btnSoft} onClick={() => sanction(view, "temporary")}>
                    Temporary ban
                  </button>
                  <button className={btnSoft} onClick={() => sanction(view, "permanent")}>
                    Permanent ban
                  </button>
                  <button className={btnSoft} onClick={() => change(view, "dismissed")}>
                    Dismiss
                  </button>
                  <button className={btnPrimary} onClick={() => change(view, "resolved")}>
                    Resolve
                  </button>
                </>
              )}
            </>
          )
        }
      >
        {view && (
          <div className="space-y-6">
            <KeyValues
              items={[
                { label: "Reason", value: view.reason },
                { label: "Source", value: view.source },
                { label: "Severity", value: view.severity },
                { label: "Type", value: view.type },
                { label: "Reporter", value: view.reporterUserId ? <UserCell userId={view.reporterUserId} /> : "Staff / Automod" },
                { label: "Created", value: fmtDateTime(view.createdAt) },
              ]}
            />
            <blockquote className="whitespace-pre-wrap rounded-xl border border-border bg-muted p-4">{view.content}</blockquote>
            <UserCell userId={view.targetUserId} />
            <KeyValues
              items={[
                { label: "Edition", value: user?.edition },
                { label: "Account status", value: user?.status },
                {
                  label: "Prior cases",
                  value: db.modCases.filter((c) => c.targetUserId === view.targetUserId && c.id !== view.id && c.createdAt < view.createdAt)
                    .length,
                },
              ]}
            />
            <Timeline
              items={[
                { id: "created", title: "Report created", at: view.createdAt },
                ...db.auditLogs.filter((l) => l.recordId === view.id).map((l) => ({ id: l.id, title: l.summary, at: l.at })),
              ]}
            />
          </div>
        )}
      </DetailSheet>
      {creating && (
        <FormModal
          open
          onOpenChange={setCreating}
          title="Create manual report"
          initial={blank}
          fields={fields}
          onSubmit={(v) => {
            if (!db.users.some((u) => u.id === v.targetUserId)) return "Choose a valid VLYO user";
            actions.create("modCases", {
              ...v,
              id: newId("MOD"),
              type: "report",
              reporterUserId: "",
              status: "open",
              moderatorId: "",
              durationHours: 0,
              createdAt: new Date().toISOString(),
              resolvedAt: "",
            });
            setCreating(false);
            toast.success("Report added to queue");
           return undefined; }}
        />
      )}
    </>
  );
}
