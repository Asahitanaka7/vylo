import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Ban,
  CheckCircle2,
  Crown,
  KeyRound,
  Link2Off,
  MailCheck,
  Pencil,
  Trash2,
  UserPlus,
  PauseCircle,
  Users as UsersIcon,
  Activity,
  ShieldAlert,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader, StatusBadge, btnPrimary, btnSoft } from "@/components/admin/ui";
import {
  DataTable,
  DetailSheet,
  EditionBadge,
  FormModal,
  KeyValues,
  MiniStat,
  StatStrip,
  Timeline,
  UserCell,
  opts,
  useConfirm,
  useRecordIntent,
  useAdminName,
  type Column,
  type FieldDef,
} from "@/components/admin/kit";
import { useActions, useDB, newId } from "@/lib/vlyo/store";
import { EDITIONS, type Edition, type UserRole, type UserStatus, type VlyoUser } from "@/lib/vlyo/types";
import { ago, fmtDate, fmtDateTime, inr, num } from "@/lib/vlyo/format";
import { COUNTRIES_LIST, editionPrice } from "@/lib/vlyo/seed";
import { within } from "@/lib/vlyo/selectors";
import { adminHead } from "@/lib/admin-meta";

export const Route = createFileRoute("/admin/users")({
  head: () => adminHead("Users", "Search VLYO users, view profiles, memberships, devices and purchase history, and manage accounts."),
  component: UsersPage,
});

const STATUSES: UserStatus[] = ["active", "pending", "suspended", "banned"];
const ROLES: UserRole[] = ["player", "creator", "partner", "moderator"];
type UserForm = Pick<
  VlyoUser,
  "name" | "username" | "email" | "edition" | "role" | "status" | "country" | "platform" | "minecraftName" | "notes"
>;

const fields: FieldDef<UserForm>[] = [
  { name: "name", label: "Full name", required: true },
  {
    name: "username",
    label: "Username",
    required: true,
    validate: (v) => (/^[a-z0-9_.]{3,24}$/.test(String(v)) ? null : "3–24 lowercase letters, numbers, . or _"),
  },
  { name: "email", label: "Email", type: "email", required: true, span: 2 },
  { name: "edition", label: "Membership", type: "select", required: true, options: opts(EDITIONS) },
  { name: "role", label: "Role", type: "select", required: true, options: opts(ROLES) },
  { name: "status", label: "Account status", type: "select", required: true, options: opts(STATUSES) },
  { name: "country", label: "Country", type: "select", required: true, options: opts(COUNTRIES_LIST) },
  { name: "platform", label: "Primary platform", type: "select", required: true, options: opts(["Windows", "Android"]) },
  { name: "minecraftName", label: "Minecraft account", placeholder: "In-game name" },
  { name: "notes", label: "Internal notes", type: "textarea", span: 2 },
];
const blank: UserForm = {
  name: "",
  username: "",
  email: "",
  edition: "Lite",
  role: "player",
  status: "active",
  country: "India",
  platform: "Windows",
  minecraftName: "",
  notes: "",
};

function UsersPage() {
  const db = useDB();
  const { users, orders, devices, subscriptions, auditLogs, bans, modCases } = db;
  const actions = useActions();
  const confirm = useConfirm();
  const adminName = useAdminName();
  const [editing, setEditing] = useState<{ id: string | null; values: UserForm } | null>(null);
  const [viewId, setViewId] = useState<string | null>(null);
  const view = users.find((u) => u.id === viewId) ?? null;

  useRecordIntent("users", { onOpen: setViewId, onCreate: () => setEditing({ id: null, values: blank }) });

  const stats = useMemo(
    () => ({
      active30: users.filter((u) => u.status === "active" && within(u.lastActiveAt, 30)).length,
      new30: users.filter((u) => within(u.joinedAt, 30)).length,
      paid: users.filter((u) => u.edition === "Private" || u.edition === "Private+").length,
      restricted: users.filter((u) => u.status === "banned" || u.status === "suspended").length,
    }),
    [users],
  );

  const save = (v: UserForm) => {
    const clash = users.find((u) => u.id !== editing?.id && (u.email.toLowerCase() === v.email.toLowerCase() || u.username === v.username));
    if (clash)
      return clash.email.toLowerCase() === v.email.toLowerCase()
        ? "This email already belongs to another VLYO ID"
        : "This username is taken";
    if (editing?.id) {
      actions.update("users", editing.id, v);
      const sub = subscriptions.find((s) => s.userId === editing.id);
      const before = users.find((u) => u.id === editing.id);
      if (sub && before && before.edition !== v.edition) changeEdition(before, v.edition, true);
      toast.success(`${v.name} updated`);
    } else {
      const id = `VL-${104200 + users.length + Math.floor(Math.random() * 9000)}`;
      const now = new Date().toISOString();
      actions.create("users", {
        ...v,
        id,
        joinedAt: now,
        lastActiveAt: now,
        minecraftUuid: "",
        minecraftLinked: Boolean(v.minecraftName),
        downloads: 0,
        playtimeHours: 0,
        emailVerified: v.status !== "pending",
      });
      actions.create(
        "subscriptions",
        {
          id: newId("SUB"),
          userId: id,
          edition: v.edition,
          price: editionPrice(v.edition),
          status: "active",
          startedAt: now,
          renewsAt: editionPrice(v.edition) ? new Date(Date.now() + 30 * 86_400_000).toISOString() : "",
          autoRenew: editionPrice(v.edition) > 0,
          history: [{ event: "new", edition: v.edition, at: now }],
        },
        { silent: true },
      );
      toast.success(`VLYO ID ${id} created for ${v.name}`);
    }
    setEditing(null);
    return undefined;
  };

  const setStatus = (u: VlyoUser, status: UserStatus, label: string) => {
    actions.update("users", u.id, { status }, { summary: `${label} account` });
    toast.success(`${u.name}: ${label.toLowerCase()}`);
  };

  const changeEdition = (u: VlyoUser, edition: Edition, silentUser = false) => {
    const sub = subscriptions.find((s) => s.userId === u.id);
    const rank = (e: Edition) => EDITIONS.indexOf(e);
    if (!silentUser) actions.update("users", u.id, { edition }, { summary: `Changed membership ${u.edition} → ${edition}` });
    if (sub)
      actions.update(
        "subscriptions",
        sub.id,
        (s) => ({
          edition,
          price: editionPrice(edition),
          status: "active" as const,
          history: [
            ...s.history,
            {
              event: rank(edition) > rank(u.edition) ? ("upgrade" as const) : ("downgrade" as const),
              edition,
              at: new Date().toISOString(),
            },
          ],
        }),
        { silent: true },
      );
  };

  const ban = (u: VlyoUser) =>
    confirm({
      title: `Ban ${u.name}?`,
      description: "The account will be blocked from all VLYO services and a ban record will be created in Bans & appeals.",
      destructive: true,
      confirmLabel: "Ban account",
      input: { label: "Ban reason", placeholder: "e.g. Cheating in ranked BedWars", required: true },
      onConfirm: (reason) => {
        actions.update("users", u.id, { status: "banned" }, { summary: "Banned account" });
        actions.create("bans", {
          id: newId("BAN"),
          userId: u.id,
          type: "temporary",
          reason,
          evidence: "Issued from user profile.",
          durationDays: 7,
          issuedBy: db.currentAdminId,
          startedAt: new Date().toISOString(),
          expiresAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
          status: "active",
          liftedAt: "",
          liftReason: "",
        });
        toast.success(`${u.name} banned for 7 days`);
      },
    });

  const remove = (list: VlyoUser[]) =>
    confirm({
      title: list.length === 1 ? `Delete ${list[0]!.name}?` : `Delete ${list.length} users?`,
      destructive: true,
      confirmLabel: "Delete",
      description: "Their VLYO ID, profile and sessions will be removed from this preview. Orders stay for accounting.",
      onConfirm: () => {
        actions.removeMany(
          "users",
          list.map((u) => u.id),
        );
        if (list.some((u) => u.id === viewId)) setViewId(null);
        toast.success(list.length === 1 ? "User deleted" : `${list.length} users deleted`);
      },
    });

  const columns: Column<VlyoUser>[] = [
    { id: "user", header: "User", cell: (u) => <UserCell userId={u.id} />, sort: (u) => u.name, csv: (u) => u.name },
    {
      id: "id",
      header: "VLYO ID",
      cell: (u) => <span className="whitespace-nowrap font-mono text-xs">{u.id}</span>,
      sort: (u) => u.id,
      hideBelow: "md",
    },
    {
      id: "edition",
      header: "Membership",
      cell: (u) => <EditionBadge edition={u.edition} />,
      sort: (u) => EDITIONS.indexOf(u.edition),
      csv: (u) => u.edition,
    },
    { id: "status", header: "Status", cell: (u) => <StatusBadge value={u.status} />, sort: (u) => u.status, csv: (u) => u.status },
    {
      id: "mc",
      header: "Minecraft",
      cell: (u) => (u.minecraftLinked ? <span>{u.minecraftName}</span> : <span className="text-muted-foreground">Not linked</span>),
      sort: (u) => u.minecraftName,
      hideBelow: "lg",
    },
    { id: "country", header: "Country", cell: (u) => u.country, sort: (u) => u.country, hideBelow: "xl" },
    {
      id: "joined",
      header: "Registered",
      cell: (u) => <span className="text-muted-foreground">{fmtDate(u.joinedAt)}</span>,
      sort: (u) => u.joinedAt,
      csv: (u) => u.joinedAt.slice(0, 10),
      hideBelow: "lg",
    },
    {
      id: "last",
      header: "Last active",
      cell: (u) => <span className="text-muted-foreground">{ago(u.lastActiveAt)}</span>,
      sort: (u) => u.lastActiveAt,
      csv: (u) => u.lastActiveAt,
    },
  ];

  const editForm = (u: VlyoUser) =>
    setEditing({
      id: u.id,
      values: {
        name: u.name,
        username: u.username,
        email: u.email,
        edition: u.edition,
        role: u.role,
        status: u.status,
        country: u.country,
        platform: u.platform,
        minecraftName: u.minecraftName,
        notes: u.notes,
      },
    });

  return (
    <>
      <PageHeader
        title="Users"
        sub="Every VLYO ID with membership, account status and connected Minecraft profile."
        actions={
          <Button variant="ghost" className={btnPrimary} onClick={() => setEditing({ id: null, values: blank })}>
            <UserPlus />
            Create user
          </Button>
        }
      />
      <StatStrip>
        <MiniStat icon={UsersIcon} label="Registered users" value={num(users.length)} />
        <MiniStat icon={Activity} label="Active in 30 days" value={num(stats.active30)} tone="good" />
        <MiniStat icon={UserPlus} label="New in 30 days" value={num(stats.new30)} />
        <MiniStat icon={Crown} label="Paid members" value={num(stats.paid)} />
        <MiniStat
          icon={ShieldAlert}
          label="Banned or suspended"
          value={num(stats.restricted)}
          tone={stats.restricted ? "warn" : "default"}
        />
      </StatStrip>

      <DataTable
        rows={users}
        columns={columns}
        exportName="vlyo-users"
        search={(u) => `${u.name} ${u.username} ${u.email} ${u.id} ${u.minecraftName}`}
        searchPlaceholder="Search name, username, email, VLYO ID…"
        tabs={[
          { value: "all", label: "All", filter: () => true },
          { value: "active", label: "Active", filter: (u) => u.status === "active" },
          { value: "pending", label: "Pending", filter: (u) => u.status === "pending" },
          { value: "restricted", label: "Suspended & banned", filter: (u) => u.status === "suspended" || u.status === "banned" },
        ]}
        filters={[
          { id: "edition", label: "Memberships", options: opts(EDITIONS), get: (u) => u.edition },
          { id: "role", label: "Roles", options: opts(ROLES), get: (u) => u.role },
          { id: "platform", label: "Platforms", options: opts(["Windows", "Android"]), get: (u) => u.platform },
          { id: "country", label: "Countries", options: opts(COUNTRIES_LIST), get: (u) => u.country },
        ]}
        date={(u) => u.joinedAt}
        initialSort={{ id: "joined", desc: true }}
        onRowClick={(u) => setViewId(u.id)}
        rowActions={[
          { label: "View profile", icon: UsersIcon, onSelect: (u) => setViewId(u.id) },
          { label: "Edit", icon: Pencil, onSelect: editForm },
          {
            label: "Reactivate",
            icon: CheckCircle2,
            onSelect: (u) => setStatus(u, "active", "Reactivated"),
            hidden: (u) => u.status === "active",
          },
          {
            label: "Suspend",
            icon: PauseCircle,
            onSelect: (u) => setStatus(u, "suspended", "Suspended"),
            hidden: (u) => u.status === "suspended" || u.status === "banned",
          },
          { label: "Ban", icon: Ban, onSelect: ban, hidden: (u) => u.status === "banned", destructive: true },
          { label: "Delete", icon: Trash2, onSelect: (u) => remove([u]), destructive: true, separatorBefore: true },
        ]}
        bulkActions={[
          {
            label: "Reactivate",
            icon: CheckCircle2,
            onRun: (list) => {
              actions.updateMany(
                "users",
                list.map((u) => u.id),
                { status: "active" },
                { summary: "Bulk reactivated accounts" },
              );
              toast.success(`${list.length} accounts reactivated`);
            },
          },
          {
            label: "Suspend",
            icon: PauseCircle,
            onRun: (list) => {
              actions.updateMany(
                "users",
                list.map((u) => u.id),
                { status: "suspended" },
                { summary: "Bulk suspended accounts" },
              );
              toast.success(`${list.length} accounts suspended`);
            },
          },
          { label: "Delete", icon: Trash2, destructive: true, onRun: remove },
        ]}
        empty={{ title: "No users yet", description: "Create the first VLYO ID to get started." }}
      />

      <FormModal
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        title={editing?.id ? "Edit user" : "Create user"}
        description={editing?.id ? `VLYO ID ${editing.id}` : "A new VLYO ID is generated automatically."}
        fields={fields}
        initial={editing?.values ?? blank}
        onSubmit={save}
        submitLabel={editing?.id ? "Save changes" : "Create user"}
      />

      {view && (
        <DetailSheet
          open
          onOpenChange={(o) => !o && setViewId(null)}
          wide
          title={view.name}
          subtitle={
            <span className="font-mono">
              {view.id} · @{view.username}
            </span>
          }
          badges={
            <>
              <EditionBadge edition={view.edition} />
              <StatusBadge value={view.status} />
              <StatusBadge value={view.role} />
              {!view.emailVerified && <StatusBadge value="unverified" tone="amber" />}
            </>
          }
          actions={
            <>
              <Button variant="ghost" className={`${btnSoft} h-9`} onClick={() => editForm(view)}>
                <Pencil />
                Edit
              </Button>
              <select
                aria-label="Change membership"
                className={`${btnSoft} h-9 pr-2`}
                value={view.edition}
                onChange={(e) => {
                  changeEdition(view, e.target.value as Edition);
                  toast.success(`Membership changed to ${e.target.value}`);
                }}
              >
                {EDITIONS.map((e) => (
                  <option key={e} value={e} className="bg-popover">
                    {e}
                  </option>
                ))}
              </select>
              {view.status !== "active" ? (
                <Button variant="ghost" className={`${btnSoft} h-9`} onClick={() => setStatus(view, "active", "Reactivated")}>
                  <CheckCircle2 />
                  Reactivate
                </Button>
              ) : (
                <Button variant="ghost" className={`${btnSoft} h-9`} onClick={() => setStatus(view, "suspended", "Suspended")}>
                  <PauseCircle />
                  Suspend
                </Button>
              )}
              {view.status !== "banned" && (
                <Button variant="ghost" className={`${btnSoft} h-9`} onClick={() => ban(view)}>
                  <Ban />
                  Ban
                </Button>
              )}
              {!view.emailVerified && (
                <Button
                  variant="ghost"
                  className={`${btnSoft} h-9`}
                  onClick={() => {
                    actions.update(
                      "users",
                      view.id,
                      { emailVerified: true, status: view.status === "pending" ? "active" : view.status },
                      { summary: "Verified email" },
                    );
                    toast.success("Email marked as verified");
                  }}
                >
                  <MailCheck />
                  Verify email
                </Button>
              )}
              <Button
                variant="ghost"
                className={`${btnSoft} h-9`}
                onClick={() => {
                  actions.log({
                    action: "update",
                    module: "users",
                    recordId: view.id,
                    recordLabel: view.name,
                    summary: "Sent password reset email",
                    before: "",
                    after: "",
                  });
                  toast.success(`Password reset email queued for ${view.email}`);
                }}
              >
                <KeyRound />
                Reset password
              </Button>
              <Button variant="ghost" className="h-9 text-destructive hover:text-destructive" onClick={() => remove([view])}>
                <Trash2 />
                Delete
              </Button>
            </>
          }
          tabs={[
            {
              value: "profile",
              label: "Profile",
              content: (
                <div className="space-y-6">
                  <KeyValues
                    items={[
                      { label: "VLYO ID", value: <span className="font-mono">{view.id}</span> },
                      { label: "Username", value: `@${view.username}` },
                      {
                        label: "Email",
                        value: (
                          <span className="flex items-center gap-2">
                            {view.email}
                            {view.emailVerified ? (
                              <StatusBadge value="verified" tone="green" />
                            ) : (
                              <StatusBadge value="unverified" tone="amber" />
                            )}
                          </span>
                        ),
                      },
                      { label: "Country", value: view.country },
                      { label: "Registered", value: fmtDateTime(view.joinedAt) },
                      { label: "Last active", value: `${ago(view.lastActiveAt)} · ${fmtDateTime(view.lastActiveAt)}` },
                      { label: "Primary platform", value: view.platform },
                      { label: "Playtime", value: `${num(view.playtimeHours)} hours` },
                      { label: "Downloads", value: num(view.downloads) },
                      { label: "Internal notes", value: view.notes || "—" },
                    ]}
                  />
                  <div className="rounded-2xl border border-border bg-surface/50 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium">Connected Minecraft account</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {view.minecraftLinked ? (
                            <>
                              {view.minecraftName} · <span className="font-mono text-xs">{view.minecraftUuid || "UUID pending"}</span>
                            </>
                          ) : (
                            "No Minecraft account linked."
                          )}
                        </p>
                      </div>
                      {view.minecraftLinked && (
                        <Button
                          variant="ghost"
                          className={`${btnSoft} h-9`}
                          onClick={() =>
                            confirm({
                              title: "Unlink Minecraft account?",
                              description: `${view.minecraftName} will be disconnected from ${view.id}. The player can link again from the launcher.`,
                              confirmLabel: "Unlink",
                              onConfirm: () => {
                                actions.update("users", view.id, { minecraftLinked: false }, { summary: "Unlinked Minecraft account" });
                                toast.success("Minecraft account unlinked");
                              },
                            })
                          }
                        >
                          <Link2Off />
                          Unlink
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ),
            },
            { value: "membership", label: "Membership", content: <MembershipTab userId={view.id} /> },
            {
              value: "purchases",
              label: "Purchases",
              count: orders.filter((o) => o.userId === view.id).length,
              content: (
                <ul className="divide-y divide-border">
                  {orders
                    .filter((o) => o.userId === view.id)
                    .map((o) => (
                      <li key={o.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                        <div className="min-w-0">
                          <p className="truncate">{o.items.map((i) => i.name).join(", ")}</p>
                          <p className="text-xs text-muted-foreground">
                            {o.id} · {o.method} · {fmtDateTime(o.createdAt)}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-3">
                          <span className="tabular-nums">{inr(o.amount)}</span>
                          <StatusBadge value={o.status} />
                        </div>
                      </li>
                    ))}
                  {!orders.some((o) => o.userId === view.id) && (
                    <p className="py-8 text-center text-sm text-muted-foreground">No purchases yet.</p>
                  )}
                </ul>
              ),
            },
            {
              value: "devices",
              label: "Devices",
              count: devices.filter((d) => d.userId === view.id).length,
              content: (
                <ul className="divide-y divide-border">
                  {devices
                    .filter((d) => d.userId === view.id)
                    .map((d) => (
                      <li key={d.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                        <div className="min-w-0">
                          <p className="truncate">{d.name}</p>
                          <p className="text-xs text-muted-foreground">
                            <span className="font-mono">{d.deviceId}</span> · {d.os} · launcher {d.launcherVersion} · {ago(d.lastActiveAt)}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <StatusBadge value={d.status} />
                          {d.status !== "revoked" && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                actions.update("devices", d.id, { status: "revoked" }, { summary: "Revoked device" });
                                toast.success(`${d.name} revoked`);
                              }}
                            >
                              Revoke
                            </Button>
                          )}
                        </div>
                      </li>
                    ))}
                  {!devices.some((d) => d.userId === view.id) && (
                    <p className="py-8 text-center text-sm text-muted-foreground">No registered devices.</p>
                  )}
                </ul>
              ),
            },
            {
              value: "moderation",
              label: "Moderation",
              count: bans.filter((b) => b.userId === view.id).length + modCases.filter((m) => m.targetUserId === view.id).length,
              content: (
                <Timeline
                  items={[
                    ...bans
                      .filter((b) => b.userId === view.id)
                      .map((b) => ({
                        id: b.id,
                        title: (
                          <>
                            <StatusBadge value={b.type} /> <span className="ml-1">{b.reason}</span>
                          </>
                        ),
                        body: `${b.id} · ${b.status} · issued by ${adminName(b.issuedBy)}`,
                        at: b.startedAt,
                        tone: "danger" as const,
                      })),
                    ...modCases
                      .filter((m) => m.targetUserId === view.id)
                      .map((m) => ({
                        id: m.id,
                        title: (
                          <>
                            <StatusBadge value={m.type} /> <span className="ml-1">{m.reason}</span>
                          </>
                        ),
                        body: `${m.id} · ${m.status.replace("_", " ")}`,
                        at: m.createdAt,
                        tone: "muted" as const,
                      })),
                  ].sort((a, b) => b.at.localeCompare(a.at))}
                  empty="Clean record — no reports or bans."
                />
              ),
            },
            {
              value: "activity",
              label: "Activity",
              content: (
                <Timeline
                  items={[
                    ...auditLogs
                      .filter((a) => a.recordId === view.id)
                      .map((a) => ({ id: a.id, title: `${adminName(a.adminId)} · ${a.summary}`, at: a.at })),
                    ...orders
                      .filter((o) => o.userId === view.id)
                      .slice(0, 5)
                      .map((o) => ({
                        id: `o-${o.id}`,
                        title: `Purchased ${o.items[0]?.name ?? "item"}`,
                        at: o.createdAt,
                        tone: "success" as const,
                      })),
                    { id: "last", title: "Last seen in VLYO launcher", at: view.lastActiveAt, tone: "muted" as const },
                    { id: "joined", title: "Created VLYO ID", at: view.joinedAt, tone: "muted" as const },
                  ].sort((a, b) => b.at.localeCompare(a.at))}
                />
              ),
            },
          ]}
        />
      )}
    </>
  );
}

function MembershipTab({ userId }: { userId: string }) {
  const sub = useDB((db) => db.subscriptions.find((s) => s.userId === userId));
  if (!sub) return <p className="py-8 text-center text-sm text-muted-foreground">No membership record.</p>;
  return (
    <div className="space-y-6">
      <KeyValues
        items={[
          { label: "Edition", value: <EditionBadge edition={sub.edition} /> },
          { label: "Status", value: <StatusBadge value={sub.status} /> },
          { label: "Price", value: sub.price ? `${inr(sub.price)}/month` : "Free" },
          { label: "Auto renew", value: sub.autoRenew ? "On" : "Off" },
          { label: "Member since", value: fmtDate(sub.startedAt) },
          { label: sub.status === "active" ? "Renews" : "Ended", value: sub.renewsAt ? fmtDate(sub.renewsAt) : "—" },
        ]}
      />
      <div>
        <p className="mb-3 text-sm font-semibold">Subscription history</p>
        <Timeline
          items={[...sub.history].reverse().map((h, i) => ({
            id: String(i),
            title: (
              <span className="capitalize">
                {h.event} · {h.edition}
              </span>
            ),
            at: h.at,
            tone: h.event === "cancellation" || h.event === "expiry" ? "danger" : h.event === "renewal" ? "success" : "brand",
          }))}
        />
      </div>
    </div>
  );
}
