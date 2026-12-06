import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Activity, MessageSquare, Users, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { PageHeader, Panel, StatCard, StatusBadge, btnPrimary, btnSoft } from "@/components/admin/ui";
import {
  DataTable,
  DetailSheet,
  FormModal,
  TrendChart,
  UserCell,
  KeyValues,
  opts,
  useConfirm,
  useRecordIntent,
  type Column,
  type FieldDef,
} from "@/components/admin/kit";
import { useDB, useActions, newId } from "@/lib/vlyo/store";
import type { Community, SocialReport } from "@/lib/vlyo/types";
import { num } from "@/lib/vlyo/format";
import { adminHead } from "@/lib/admin-meta";
export const Route = createFileRoute("/admin/social")({
  head: () => adminHead("Social", "Manage Minecraft communities, clans and reported social content across VLYO."),
  component: Page,
});
const blank: Community = {
  id: "",
  name: "",
  type: "Community",
  ownerId: "",
  memberIds: [],
  members: 0,
  visibility: "public",
  status: "active",
  description: "",
  createdAt: "",
  reports: 0,
  postsPerDay: 0,
};
function Page() {
  const db = useDB();
  const a = useActions();
  const confirm = useConfirm();
  const [edit, setEdit] = useState<Community | null>(null);
  const [viewId, setViewId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const view = db.communities.find((c) => c.id === viewId);
  useRecordIntent("social", { onOpen: setViewId, onCreate: () => setEdit(blank) });
  const users = db.users.map((u) => ({ value: u.id, label: `${u.name} · ${u.id}` }));
  const fields: FieldDef<Community>[] = [
    { name: "name", label: "Community name", required: true },
    { name: "type", label: "Type", type: "select", required: true, options: opts(["Community", "Group", "Clan", "Creator hub"]) },
    { name: "ownerId", label: "Owner", type: "select", required: true, options: users },
    { name: "visibility", label: "Visibility", type: "select", required: true, options: opts(["public", "private", "invite_only"]) },
    { name: "description", label: "Description", type: "textarea", required: true },
    { name: "status", label: "Status", type: "select", required: true, options: opts(["active", "restricted", "archived"]) },
  ];
  const communityStatus = (c: Community, status: Community["status"]) =>
    confirm({
      title: `Set ${c.name} to ${status}?`,
      description: "This changes community access and moderation status.",
      onConfirm: () => {
        a.update("communities", c.id, { status });
        toast.success("Community updated");
      },
    });
  const moderate = (r: SocialReport, kind: "removed" | "dismissed" | "warning" | "ban") =>
    confirm({
      title: `${kind === "removed" ? "Remove content" : kind === "dismissed" ? "Dismiss report" : kind === "warning" ? "Warn user" : "Ban user"}?`,
      description: "The decision will be recorded in the shared moderation store.",
      destructive: kind === "ban" || kind === "removed",
      onConfirm: () => {
        const now = new Date().toISOString();
        if (kind === "removed" || kind === "dismissed") a.update("socialReports", r.id, { status: kind });
        else {
          if (kind === "warning")
            a.create("modCases", {
              id: newId("MOD"),
              type: "warning",
              targetUserId: r.targetUserId,
              reporterUserId: r.reporterUserId,
              reason: r.reason,
              content: r.content,
              source: "Community",
              severity: "medium",
              status: "resolved",
              moderatorId: db.currentAdminId,
              durationHours: 0,
              createdAt: now,
              resolvedAt: now,
            });
          else {
            a.create("bans", {
              id: newId("BAN"),
              userId: r.targetUserId,
              type: "temporary",
              reason: r.reason,
              evidence: r.content,
              durationDays: 7,
              issuedBy: db.currentAdminId,
              startedAt: now,
              expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
              status: "active",
              liftedAt: "",
              liftReason: "",
            });
            a.update("users", r.targetUserId, { status: "banned" });
          }
          a.update("socialReports", r.id, { status: "removed" });
        }
        toast.success("Moderation decision recorded");
      },
    });
  const cols: Column<Community>[] = [
    { id: "name", header: "Name", cell: (c) => c.name, sort: (c) => c.name },
    { id: "type", header: "Type", cell: (c) => c.type },
    { id: "owner", header: "Owner", cell: (c) => <UserCell userId={c.ownerId} /> },
    { id: "members", header: "Members", cell: (c) => num(c.members), sort: (c) => c.members },
    { id: "visibility", header: "Visibility", cell: (c) => <StatusBadge value={c.visibility} />, csv: (c) => c.visibility },
    { id: "posts", header: "Posts/day", cell: (c) => c.postsPerDay },
    { id: "reports", header: "Reports", cell: (c) => db.socialReports.filter((r) => r.communityId === c.id && r.status === "open").length },
    { id: "status", header: "Status", cell: (c) => <StatusBadge value={c.status} />, csv: (c) => c.status },
  ];
  const reports = (rows: SocialReport[]) => (
    <DataTable
      rows={rows}
      exportName="vlyo-social-reports"
      search={(r) => `${r.content} ${r.reason}`}
      columns={[
        {
          id: "content",
          header: "Content",
          cell: (r) => <blockquote className="max-w-xs whitespace-normal">“{r.content}”</blockquote>,
          csv: (r) => r.content,
        },
        {
          id: "community",
          header: "Community",
          cell: (r) => db.communities.find((c) => c.id === r.communityId)?.name ?? "Removed community",
        },
        { id: "reporter", header: "Reporter", cell: (r) => <UserCell userId={r.reporterUserId} /> },
        { id: "target", header: "Target", cell: (r) => <UserCell userId={r.targetUserId} /> },
        { id: "reason", header: "Reason", cell: (r) => r.reason },
        { id: "status", header: "Status", cell: (r) => <StatusBadge value={r.status} />, csv: (r) => r.status },
      ]}
      filters={[{ id: "status", label: "Status", options: opts(["open", "removed", "dismissed"]), get: (r) => r.status }]}
      rowActions={[
        { label: "Remove content", hidden: (r) => r.status !== "open", onSelect: (r) => moderate(r, "removed") },
        { label: "Dismiss", hidden: (r) => r.status !== "open", onSelect: (r) => moderate(r, "dismissed") },
        { label: "Warn user", hidden: (r) => r.status !== "open", onSelect: (r) => moderate(r, "warning") },
        { label: "Ban user", hidden: (r) => r.status !== "open", destructive: true, onSelect: (r) => moderate(r, "ban") },
      ]}
    />
  );
  const table = (rows: Community[]) => (
    <DataTable
      rows={rows}
      columns={cols}
      exportName="vlyo-communities"
      search={(c) => `${c.name} ${c.type} ${c.description}`}
      onRowClick={(c) => setViewId(c.id)}
      filters={[{ id: "status", label: "Status", options: opts(["active", "restricted", "archived"]), get: (c) => c.status }]}
      rowActions={[
        { label: "View", onSelect: (c) => setViewId(c.id) },
        { label: "Edit", onSelect: setEdit },
        { label: "Restrict", hidden: (c) => c.status === "restricted", onSelect: (c) => communityStatus(c, "restricted") },
        { label: "Archive", hidden: (c) => c.status === "archived", onSelect: (c) => communityStatus(c, "archived") },
        { label: "Restore", hidden: (c) => c.status === "active", onSelect: (c) => communityStatus(c, "active") },
        {
          label: "Delete",
          destructive: true,
          onSelect: (c) =>
            confirm({
              title: `Delete ${c.name}?`,
              description: "The community will be removed. Historical reports remain available.",
              destructive: true,
              onConfirm: () => {
                a.remove("communities", c.id);
                toast.success("Community deleted");
              },
            }),
        },
      ]}
    />
  );
  return (
    <div className="space-y-6">
      <PageHeader
        title="Social"
        sub="Communities built around Minecraft and the people who play it."
        actions={
          <button className={btnPrimary} onClick={() => setEdit(blank)}>
            Create community
          </button>
        }
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Friend connections" value={num(db.users.length * 14)} icon={Users} hint="Sample estimate" />
        <StatCard
          label="Messages today"
          value={num(db.communities.reduce((n, c) => n + c.postsPerDay, 0) * 3)}
          icon={MessageSquare}
          hint="Derived from community posting volume"
        />
        <StatCard label="Communities" value={num(db.communities.length)} icon={Activity} />
        <StatCard label="Open social reports" value={num(db.socialReports.filter((r) => r.status === "open").length)} icon={ShieldAlert} />
      </div>
      <Panel title="Social activity · 30 days" sub="Estimated social participation from daily active players">
        <TrendChart
          data={db.dailyMetrics.slice(-30).map((d) => ({ date: d.date, activity: Math.round(d.dau * 0.6) }))}
          x="date"
          series={[{ key: "activity", label: "Social activity" }]}
        />
      </Panel>
      <Tabs defaultValue="communities">
        <TabsList className="h-auto flex-wrap">
          <TabsTrigger value="communities">Communities</TabsTrigger>
          <TabsTrigger value="groups">Groups</TabsTrigger>
          <TabsTrigger value="reported">Reported content</TabsTrigger>
        </TabsList>
        <TabsContent value="communities">{table(db.communities)}</TabsContent>
        <TabsContent value="groups">{table(db.communities.filter((c) => ["Group", "Clan"].includes(c.type)))}</TabsContent>
        <TabsContent value="reported">{reports(db.socialReports)}</TabsContent>
      </Tabs>
      {edit && (
        <FormModal
          open
          onOpenChange={(o) => {
            if (!o) setEdit(null);
          }}
          title={edit.id ? "Edit community" : "Create community"}
          fields={fields}
          initial={edit}
          onSubmit={(v) => {
            if (db.communities.some((c) => c.id !== v.id && c.name.toLowerCase() === v.name.toLowerCase()))
              return "A community with this name already exists";
            if (v.id) a.update("communities", v.id, v);
            else
              a.create("communities", { ...v, id: newId("COM"), memberIds: [v.ownerId], members: 1, createdAt: new Date().toISOString() });
            setEdit(null);
            toast.success("Community saved");
           return undefined; }}
        />
      )}
      <DetailSheet
        wide
        open={!!view}
        onOpenChange={(o) => {
          if (!o) {
            setViewId(null);
            setAdding(false);
          }
        }}
        title={view?.name ?? "Community"}
        tabs={
          view
            ? [
                {
                  value: "overview",
                  label: "Overview",
                  content: (
                    <div className="space-y-5">
                      <p>{view.description}</p>
                      <KeyValues
                        items={[
                          { label: "Owner", value: <UserCell userId={view.ownerId} /> },
                          { label: "Members", value: num(view.members) },
                          { label: "Visibility", value: view.visibility },
                          { label: "Status", value: <StatusBadge value={view.status} /> },
                        ]}
                      />
                      <button className={btnSoft} onClick={() => setEdit(view)}>
                        Edit community
                      </button>
                    </div>
                  ),
                },
                {
                  value: "members",
                  label: "Members",
                  content: (
                    <div className="space-y-4">
                      <p className="text-xs text-muted-foreground">
                        Showing {view.memberIds.length} sample members of {num(view.members)} total.
                      </p>
                      <button className={btnSoft} onClick={() => setAdding(true)}>
                        Add member
                      </button>
                      {view.memberIds.map((id) => (
                        <div key={id} className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
                          <UserCell userId={id} />
                          <button
                            className={btnSoft}
                            disabled={id === view.ownerId}
                            onClick={() =>
                              confirm({
                                title: "Remove community member?",
                                description: "The owner cannot be removed. The member count will decrease.",
                                destructive: true,
                                onConfirm: () => {
                                  a.update("communities", view.id, (c) => ({
                                    memberIds: c.memberIds.filter((x) => x !== id),
                                    members: Math.max(0, c.members - 1),
                                  }));
                                  toast.success("Member removed");
                                },
                              })
                            }
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  ),
                },
                { value: "moderation", label: "Moderation", content: reports(db.socialReports.filter((r) => r.communityId === view.id)) },
              ]
            : []
        }
      />
      {adding && view && (
        <FormModal
          open
          onOpenChange={setAdding}
          title="Add member"
          initial={{ userId: "" }}
          fields={[
            {
              name: "userId",
              label: "User",
              type: "select",
              required: true,
              options: users.filter((u) => !view.memberIds.includes(u.value)),
            },
          ]}
          onSubmit={(v) => {
            if (view.memberIds.includes(v.userId)) return "Already a member";
            a.update("communities", view.id, (c) => ({ memberIds: [...c.memberIds, v.userId], members: c.members + 1 }));
            setAdding(false);
            toast.success("Member added");
           return undefined; }}
        />
      )}
    </div>
  );
}
