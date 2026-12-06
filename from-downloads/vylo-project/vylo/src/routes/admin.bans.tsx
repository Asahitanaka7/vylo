import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader, StatusBadge, btnPrimary, btnSoft } from "@/components/admin/ui";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  DataTable,
  DetailSheet,
  FormModal,
  KeyValues,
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
import { type Ban, type Appeal } from "@/lib/vlyo/types";
import { within } from "@/lib/vlyo/selectors";
import { fmtDateTime } from "@/lib/vlyo/format";
import { adminHead } from "@/lib/admin-meta";
export const Route = createFileRoute("/admin/bans")({
  head: () => adminHead("Bans & appeals", "Manage VYLO account restrictions, ban history and player appeals."),
  component: Page,
});
type Values = Pick<Ban, "userId" | "type" | "durationDays" | "reason" | "evidence">;
const blank: Values = { userId: "", type: "temporary", durationDays: 7, reason: "", evidence: "" };
function Page() {
  const db = useDB(),
    actions = useActions(),
    confirm = useConfirm();
  const [tab, setTab] = useState("bans"),
    [viewId, setViewId] = useState<string | null>(null),
    [appealId, setAppealId] = useState<string | null>(null),
    [edit, setEdit] = useState<{ id: string | null; values: Values } | null>(null);
  const view = db.bans.find((b) => b.id === viewId),
    appeal = db.appeals.find((a) => a.id === appealId);
  useRecordIntent("bans", {
    onOpen: (id) => {
      if (db.appeals.some((a) => a.id === id)) {
        setTab("appeals");
        setAppealId(id);
      } else setViewId(id);
    },
    onCreate: () => setEdit({ id: null, values: blank }),
  });
  const lift = (b: Ban, note: string) => {
    actions.update("bans", b.id, { status: "lifted", liftedAt: new Date().toISOString(), liftReason: note });
    if (!db.bans.some((other) => other.id !== b.id && other.userId === b.userId && other.status === "active"))
      actions.update("users", b.userId, { status: "active" });
  };
  const askLift = (b: Ban) =>
    confirm({
      title: "Lift this ban?",
      input: { label: "Unban reason", required: true },
      onConfirm: (note) => {
        lift(b, note);
        toast.success("Ban lifted");
      },
    });
  const remove = (b: Ban) =>
    confirm({
      title: "Delete ban record?",
      description: "Lift active restrictions before deleting their history.",
      destructive: true,
      onConfirm: () => {
        if (b.status === "active") {
          toast.error("Lift the ban before deleting");
          return;
        }
        actions.remove("bans", b.id);
        setViewId(null);
        toast.success("Ban deleted");
      },
    });
  const extend = (b: Ban) =>
    confirm({
      title: "Extend ban by 7 days?",
      onConfirm: () => {
        actions.update("bans", b.id, {
          durationDays: b.durationDays + 7,
          expiresAt: new Date(Date.parse(b.expiresAt) + 7 * 86400000).toISOString(),
        });
        toast.success("Ban extended");
      },
    });
  const decide = (a: Appeal, approved: boolean) =>
    confirm({
      title: approved ? "Approve appeal and lift ban?" : "Reject appeal?",
      input: { label: "Decision note", required: true },
      onConfirm: (note) => {
        const b = db.bans.find((b) => b.id === a.banId);
        if (approved && !b) {
          toast.error("Related ban no longer exists");
          return;
        }
        actions.update("appeals", a.id, {
          status: approved ? "approved" : "rejected",
          reviewerId: db.currentAdminId,
          decisionNote: note,
          decidedAt: new Date().toISOString(),
        });
        if (approved && b) lift(b, note);
        toast.success(approved ? "Appeal approved; ban lifted" : "Appeal rejected");
      },
    });
  const fields: FieldDef<Values>[] = [
    {
      name: "userId",
      label: "VYLO user",
      type: "select",
      required: true,
      options: db.users.map((u) => ({ value: u.id, label: `${u.name} · ${u.id}` })),
      hidden: () => Boolean(edit?.id),
    },
    { name: "type", label: "Ban type", type: "select", required: true, options: opts(["temporary", "permanent"]) },
    {
      name: "durationDays",
      label: "Duration in days",
      type: "number",
      min: 1,
      max: 3650,
      required: true,
      hidden: (v) => v.type === "permanent",
    },
    { name: "reason", label: "Reason", type: "textarea", required: true },
    { name: "evidence", label: "Evidence", type: "textarea" },
  ];
  const columns: Column<Ban>[] = [
    { id: "id", header: "Ban ID", cell: (b) => b.id },
    { id: "user", header: "User", cell: (b) => <UserCell userId={b.userId} /> },
    { id: "type", header: "Type", cell: (b) => <StatusBadge value={b.type} /> },
    { id: "reason", header: "Reason", cell: (b) => b.reason },
    { id: "duration", header: "Duration", cell: (b) => (b.type === "permanent" ? "Permanent" : `${b.durationDays} days`) },
    { id: "issued", header: "Issued by", cell: (b) => <AdminCell adminId={b.issuedBy} /> },
    { id: "started", header: "Started", cell: (b) => fmtDateTime(b.startedAt), sort: (b) => b.startedAt },
    { id: "expires", header: "Expires", cell: (b) => fmtDateTime(b.expiresAt) },
    { id: "status", header: "Status", cell: (b) => <StatusBadge value={b.status} /> },
  ];
  return (
    <>
      <PageHeader
        title="Bans & appeals"
        sub="Account restrictions and player reviews across the VYLO ecosystem."
        actions={
          <button className={btnPrimary} onClick={() => setEdit({ id: null, values: blank })}>
            Create ban
          </button>
        }
      />
      <StatStrip>
        {[
          ["Active bans", db.bans.filter((b) => b.status === "active").length],
          ["Temporary", db.bans.filter((b) => b.status === "active" && b.type === "temporary").length],
          ["Permanent", db.bans.filter((b) => b.status === "active" && b.type === "permanent").length],
          ["Pending appeals", db.appeals.filter((a) => a.status === "pending").length],
          ["Lifted in 30d", db.bans.filter((b) => b.status === "lifted" && within(b.liftedAt, 30)).length],
        ].map(([label, value]) => (
          <MiniStat key={label} label={String(label)} value={value} />
        ))}
      </StatStrip>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="bans">Bans</TabsTrigger>
          <TabsTrigger value="appeals">Appeals</TabsTrigger>
        </TabsList>
        <TabsContent value="bans">
          <DataTable
            rows={db.bans}
            columns={columns}
            exportName="vylo-bans"
            search={(b) => `${b.id} ${b.reason} ${db.users.find((u) => u.id === b.userId)?.name ?? b.userId}`}
            tabs={[
              { value: "active", label: "Active", filter: (b) => b.status === "active" },
              { value: "temporary", label: "Temporary", filter: (b) => b.status === "active" && b.type === "temporary" },
              { value: "permanent", label: "Permanent", filter: (b) => b.status === "active" && b.type === "permanent" },
              { value: "history", label: "History", filter: (b) => b.status !== "active" },
            ]}
            onRowClick={(b) => setViewId(b.id)}
            rowActions={[
              { label: "View", onSelect: (b) => setViewId(b.id) },
              { label: "Edit", onSelect: (b) => setEdit({ id: b.id, values: b }) },
              { label: "Extend +7 days", hidden: (b) => b.type !== "temporary" || b.status !== "active", onSelect: extend },
              { label: "Lift / unban", hidden: (b) => b.status !== "active", onSelect: askLift },
              { label: "Delete", destructive: true, onSelect: remove },
            ]}
          />
        </TabsContent>
        <TabsContent value="appeals">
          <DataTable
            rows={db.appeals}
            columns={[
              { id: "id", header: "Appeal ID", cell: (a) => a.id },
              { id: "user", header: "User", cell: (a) => <UserCell userId={a.userId} /> },
              { id: "message", header: "Message", cell: (a) => a.message },
              { id: "status", header: "Status", cell: (a) => <StatusBadge value={a.status} /> },
              { id: "at", header: "Submitted", cell: (a) => fmtDateTime(a.submittedAt) },
            ]}
            exportName="vylo-appeals"
            search={(a) => `${a.id} ${a.message} ${a.userId}`}
            tabs={["pending", "approved", "rejected"].map((status) => ({
              value: status,
              label: status,
              filter: (a: Appeal) => a.status === status,
            }))}
            onRowClick={(a) => setAppealId(a.id)}
            rowActions={[
              { label: "View", onSelect: (a) => setAppealId(a.id) },
              { label: "Approve", hidden: (a) => a.status !== "pending", onSelect: (a) => decide(a, true) },
              { label: "Reject", hidden: (a) => a.status !== "pending", onSelect: (a) => decide(a, false) },
            ]}
          />
        </TabsContent>
      </Tabs>
      <DetailSheet
        open={Boolean(view)}
        onOpenChange={(o) => {
          if (!o) setViewId(null);
        }}
        title={view?.id ?? "Ban"}
        actions={
          view?.status === "active" && (
            <button className={btnSoft} onClick={() => askLift(view)}>
              Lift ban
            </button>
          )
        }
      >
        {view && (
          <div className="space-y-6">
            <UserCell userId={view.userId} />
            <KeyValues items={Object.entries(view).map(([label, value]) => ({ label, value: String(value) }))} />
            <h3>Ban history</h3>
            {db.bans
              .filter((b) => b.userId === view.userId)
              .map((b) => (
                <p key={b.id}>
                  {b.id} · {b.reason} · {b.status}
                </p>
              ))}
            <h3>Related appeals</h3>
            {db.appeals
              .filter((a) => a.banId === view.id)
              .map((a) => (
                <p key={a.id}>
                  {a.message} · {a.status} · {a.decisionNote}
                </p>
              ))}
          </div>
        )}
      </DetailSheet>
      <DetailSheet
        open={Boolean(appeal)}
        onOpenChange={(o) => {
          if (!o) setAppealId(null);
        }}
        title={appeal?.id ?? "Appeal"}
        actions={
          appeal?.status === "pending" && (
            <>
              <button className={btnPrimary} onClick={() => decide(appeal, true)}>
                Approve
              </button>
              <button className={btnSoft} onClick={() => decide(appeal, false)}>
                Reject
              </button>
            </>
          )
        }
      >
        {appeal && (
          <div className="space-y-5">
            <UserCell userId={appeal.userId} />
            <blockquote className="rounded-xl border border-border p-4">{appeal.message}</blockquote>
            <KeyValues
              items={[
                { label: "Ban", value: appeal.banId },
                { label: "Ban reason", value: db.bans.find((b) => b.id === appeal.banId)?.reason ?? "Removed" },
                { label: "Decision", value: appeal.decisionNote },
                { label: "Status", value: appeal.status },
              ]}
            />
          </div>
        )}
      </DetailSheet>
      {edit && (
        <FormModal
          open
          onOpenChange={(o) => {
            if (!o) setEdit(null);
          }}
          title={edit.id ? "Edit ban" : "Create ban"}
          fields={fields}
          initial={edit.values}
          onSubmit={(v) => {
            if (!db.users.some((u) => u.id === v.userId)) return "Choose an existing user";
            if (v.type === "temporary" && (!Number.isInteger(v.durationDays) || v.durationDays < 1))
              return "Duration must be a positive whole number";
            confirm({
              title: edit.id ? "Update account restriction?" : "Ban this VYLO account?",
              destructive: true,
              onConfirm: () => {
                const now = new Date().toISOString(),
                  old = db.bans.find((b) => b.id === edit.id),
                  startedAt = old?.startedAt ?? now;
                const values = {
                  ...v,
                  durationDays: v.type === "permanent" ? 0 : v.durationDays,
                  expiresAt: v.type === "permanent" ? "" : new Date(Date.parse(startedAt) + v.durationDays * 86400000).toISOString(),
                };
                if (edit.id) actions.update("bans", edit.id, values);
                else
                  actions.create("bans", {
                    ...values,
                    id: newId("BAN"),
                    issuedBy: db.currentAdminId,
                    startedAt,
                    status: "active",
                    liftedAt: "",
                    liftReason: "",
                  });
                if (!old || old.status === "active") actions.update("users", v.userId, { status: "banned" });
                setEdit(null);
                toast.success("Ban saved");
              },
            });
           return undefined; }}
        />
      )}
    </>
  );
}
