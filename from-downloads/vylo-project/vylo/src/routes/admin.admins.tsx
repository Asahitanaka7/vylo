import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { adminHead } from "@/lib/admin-meta";
import { MODULES } from "@/lib/vlyo/modules";
import { newId, useActions, useDB } from "@/lib/vlyo/store";
import type { AdminAccount, AdminInvite, AuditLog } from "@/lib/vlyo/types";
import { fmtDate, fmtDateTime } from "@/lib/vlyo/format";
import {
  AdminCell,
  DataTable,
  DetailSheet,
  FormModal,
  MiniStat,
  StatStrip,
  Timeline,
  useConfirm,
  useRecordIntent,
  type Column,
  type FieldDef,
} from "@/components/admin/kit";
import { Avatar, PageHeader, StatusBadge, btnPrimary, btnSoft } from "@/components/admin/ui";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StaffAccountsPanel } from "@/components/admin/staff-accounts";
import { useAuth } from "@/lib/vlyo/auth";

export const Route = createFileRoute("/admin/admins")({
  head: () => adminHead("Admin management", "Manage VYLO administrators, invitations, account security and staff activity."),
  component: AdminsPage,
});

type AccountForm = Pick<AdminAccount, "name" | "email" | "title" | "roleId" | "twoFactor">;
type InviteForm = Pick<AdminInvite, "email" | "roleId">;

function AdminsPage() {
  const auth = useAuth();
  // With Supabase configured this page manages real sign-in accounts; the
  // directory below is the offline preview of the same module.
  if (auth.configured) return <StaffAccountsPanel />;
  return <AdminDirectoryPreview />;
}

function AdminDirectoryPreview() {
  const db = useDB();
  const actions = useActions();
  const confirm = useConfirm();
  const { admins, invites, roles, auditLogs } = db;
  const [editing, setEditing] = useState<{
    id: string | null;
    values: AccountForm;
  } | null>(null);
  const [inviting, setInviting] = useState(false);
  const [viewId, setViewId] = useState<string | null>(null);
  const view = admins.find((admin) => admin.id === viewId);
  const roleOptions = roles.map((role) => ({
    value: role.id,
    label: role.name,
  }));
  const defaultRole = roles.find((role) => role.name === "Support")?.id ?? roles[0]?.id ?? "";
  const inviteInitial: InviteForm = { email: "", roleId: defaultRole };

  const create = () =>
    setEditing({
      id: null,
      values: {
        name: "",
        email: "",
        title: "",
        roleId: defaultRole,
        twoFactor: false,
      },
    });

  useRecordIntent("admins", { onOpen: setViewId, onCreate: create });

  const roleName = (id: string) => roles.find((role) => role.id === id)?.name ?? "Unknown role";
  const isSuper = (id: string) => roleName(id) === "Super Admin";
  const superCount = admins.filter((admin) => isSuper(admin.roleId)).length;

  const rolePill = (id: string) => {
    const role = roles.find((item) => item.id === id);
    return (
      <span
        className="inline-flex whitespace-nowrap rounded-full border border-border px-2 py-1 text-xs"
        style={role ? { color: `oklch(0.75 0.16 ${role.color})` } : undefined}
      >
        {role?.name ?? "Unknown role"}
      </span>
    );
  };

  const fields: FieldDef<AccountForm>[] = [
    { name: "name", label: "Full name", required: true },
    { name: "email", label: "Email", type: "email", required: true },
    { name: "title", label: "Job title" },
    {
      name: "roleId",
      label: "Role",
      type: "select",
      options: roleOptions,
      required: true,
    },
    {
      name: "twoFactor",
      label: "Two-factor authentication enabled",
      type: "switch",
    },
  ];

  const inviteFields: FieldDef<InviteForm>[] = [
    { name: "email", label: "Email", type: "email", required: true },
    {
      name: "roleId",
      label: "Role",
      type: "select",
      options: roleOptions,
      required: true,
    },
  ];

  const emailTaken = (email: string, exceptId?: string) => {
    const normalized = email.trim().toLowerCase();
    return admins.some((admin) => admin.id !== exceptId && admin.email.trim().toLowerCase() === normalized);
  };

  const saveAccount = (values: AccountForm) => {
    const normalized = {
      ...values,
      name: values.name.trim(),
      email: values.email.trim().toLowerCase(),
      title: values.title.trim(),
    };
    if (!roles.some((role) => role.id === values.roleId)) return "Select an existing role.";
    if (emailTaken(normalized.email, editing?.id ?? undefined)) return "This email already belongs to an administrator.";
    const before = admins.find((admin) => admin.id === editing?.id);
    if (before && isSuper(before.roleId) && !isSuper(values.roleId) && superCount <= 1) return "The last Super Admin cannot be reassigned.";

    if (before) {
      actions.update("admins", before.id, normalized);
      toast.success("Administrator updated");
    } else {
      const now = new Date().toISOString();
      actions.create("admins", {
        ...normalized,
        id: newId("ADM"),
        status: "active",
        createdAt: now,
        lastActiveAt: "",
      });
      toast.success("Administrator created");
    }
    setEditing(null);
    return undefined;
  };

  const changeStatus = (admin: AdminAccount) => {
    const suspend = admin.status === "active";
    if (suspend && admin.id === db.currentAdminId) {
      toast.error("You cannot suspend your own account.");
      return;
    }
    if (
      suspend &&
      isSuper(admin.roleId) &&
      !admins.some((other) => other.id !== admin.id && isSuper(other.roleId) && other.status === "active")
    ) {
      toast.error("Keep at least one active Super Admin.");
      return;
    }
    confirm({
      title: `${suspend ? "Suspend" : "Reactivate"} ${admin.name}?`,
      description: suspend ? "This administrator will lose access to VYLO administration." : "Restore this administrator's account access.",
      destructive: suspend,
      confirmLabel: suspend ? "Suspend account" : "Reactivate account",
      onConfirm: () => {
        actions.update(
          "admins",
          admin.id,
          { status: suspend ? "suspended" : "active" },
          { action: "status", summary: suspend ? "Suspended admin" : "Reactivated admin" },
        );
        toast.success(suspend ? "Administrator suspended" : "Administrator reactivated");
      },
    });
  };

  const remove = (admin: AdminAccount) => {
    if (admin.id === db.currentAdminId) {
      toast.error("You cannot remove your own account.");
      return;
    }
    if (isSuper(admin.roleId) && superCount <= 1) {
      toast.error("The last Super Admin cannot be removed.");
      return;
    }
    confirm({
      title: `Remove ${admin.name}?`,
      description: "Remove this administrator. Historical audit events are retained.",
      destructive: true,
      confirmLabel: "Remove administrator",
      onConfirm: () => {
        actions.remove("admins", admin.id);
        if (viewId === admin.id) setViewId(null);
        toast.success("Administrator removed");
      },
    });
  };

  const resetTwoFactor = (admin: AdminAccount) =>
    confirm({
      title: `Reset 2FA for ${admin.name}?`,
      description: "Clear this administrator's two-factor status. They must enroll again.",
      destructive: true,
      confirmLabel: "Reset 2FA",
      onConfirm: () => {
        actions.update("admins", admin.id, { twoFactor: false }, { summary: `Reset two-factor authentication for ${admin.name}` });
        toast.success("Two-factor authentication reset");
      },
    });

  const accept = (invite: AdminInvite) => {
    if (invite.status !== "pending") return;
    if (emailTaken(invite.email)) {
      toast.error("An administrator already uses this email.");
      return;
    }
    if (!roles.some((role) => role.id === invite.roleId)) {
      toast.error("The invitation role no longer exists.");
      return;
    }
    confirm({
      title: "Mark invitation accepted?",
      description: `Create an active administrator for ${invite.email}.`,
      confirmLabel: "Create administrator",
      onConfirm: () => {
        const now = new Date().toISOString();
        actions.create("admins", {
          id: newId("ADM"),
          name: invite.email.split("@")[0] || "VYLO administrator",
          email: invite.email,
          roleId: invite.roleId,
          title: "",
          status: "active",
          twoFactor: false,
          createdAt: now,
          lastActiveAt: "",
        });
        actions.update("invites", invite.id, { status: "accepted" });
        toast.success("Invitation accepted and administrator created");
      },
    });
  };

  const accountColumns: Column<AdminAccount>[] = [
    {
      id: "admin",
      header: "Administrator",
      cell: (admin) => (
        <div className="flex items-center gap-3">
          <Avatar name={admin.name} />
          <div>
            <p className="font-medium">{admin.name}</p>
            <p className="text-xs text-muted-foreground">{admin.email}</p>
          </div>
        </div>
      ),
      sort: (admin) => admin.name,
      csv: (admin) => `${admin.name} <${admin.email}>`,
    },
    { id: "title", header: "Title", cell: (admin) => admin.title || "—", sort: (admin) => admin.title },
    { id: "role", header: "Role", cell: (admin) => rolePill(admin.roleId), csv: (admin) => roleName(admin.roleId) },
    {
      id: "twoFactor",
      header: "2FA",
      cell: (admin) => <StatusBadge value={admin.twoFactor ? "Enabled" : "Not enabled"} />,
      csv: (admin) => admin.twoFactor,
    },
    { id: "status", header: "Status", cell: (admin) => <StatusBadge value={admin.status} />, sort: (admin) => admin.status },
    {
      id: "lastActive",
      header: "Last active",
      cell: (admin) => (admin.lastActiveAt ? fmtDateTime(admin.lastActiveAt) : "Never"),
      sort: (admin) => admin.lastActiveAt,
    },
    { id: "created", header: "Created", cell: (admin) => fmtDate(admin.createdAt), sort: (admin) => admin.createdAt },
  ];

  const inviteColumns: Column<AdminInvite>[] = [
    { id: "email", header: "Email", cell: (invite) => invite.email, sort: (invite) => invite.email },
    { id: "role", header: "Role", cell: (invite) => rolePill(invite.roleId), csv: (invite) => roleName(invite.roleId) },
    {
      id: "inviter",
      header: "Invited by",
      cell: (invite) => <AdminCell adminId={invite.invitedBy} />,
      csv: (invite) => admins.find((admin) => admin.id === invite.invitedBy)?.name ?? invite.invitedBy,
    },
    { id: "sent", header: "Sent", cell: (invite) => fmtDateTime(invite.sentAt), sort: (invite) => invite.sentAt },
    { id: "status", header: "Status", cell: (invite) => <StatusBadge value={invite.status} />, sort: (invite) => invite.status },
  ];

  const activityColumns: Column<AuditLog>[] = [
    { id: "at", header: "Timestamp", cell: (event) => fmtDateTime(event.at), sort: (event) => event.at },
    {
      id: "admin",
      header: "Administrator",
      cell: (event) => <AdminCell adminId={event.adminId} />,
      csv: (event) => admins.find((admin) => admin.id === event.adminId)?.name ?? event.adminId,
    },
    { id: "action", header: "Action", cell: (event) => <StatusBadge value={event.action} />, csv: (event) => event.action },
    {
      id: "module",
      header: "Module",
      cell: (event) => MODULES.find((module) => module.key === event.module)?.title ?? event.module,
      csv: (event) => event.module,
    },
    { id: "summary", header: "Summary", cell: (event) => event.summary, csv: (event) => event.summary },
  ];

  return (
    <>
      <PageHeader
        title="Admin management"
        sub="Manage the people operating the VYLO ecosystem."
        actions={
          <div className="flex flex-wrap gap-2">
            <button className={btnSoft} onClick={() => setInviting(true)}>
              Invite admin
            </button>
            <button className={btnPrimary} onClick={create}>
              Create admin account
            </button>
          </div>
        }
      />
      <StatStrip>
        <MiniStat label="Administrators" value={admins.length} />
        <MiniStat label="Active" value={admins.filter((admin) => admin.status === "active").length} />
        <MiniStat label="Suspended" value={admins.filter((admin) => admin.status === "suspended").length} />
        <MiniStat
          label="2FA coverage"
          value={`${admins.length ? Math.round((admins.filter((admin) => admin.twoFactor).length / admins.length) * 100) : 0}%`}
        />
        <MiniStat label="Pending invitations" value={invites.filter((invite) => invite.status === "pending").length} />
      </StatStrip>

      <Tabs defaultValue="accounts">
        <TabsList className="mb-6 h-auto flex-wrap">
          <TabsTrigger value="accounts">Admin accounts</TabsTrigger>
          <TabsTrigger value="invitations">Invitations</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
        </TabsList>
        <TabsContent value="accounts">
          <DataTable
            rows={admins}
            columns={accountColumns}
            search={(admin) => `${admin.name} ${admin.email} ${admin.title} ${roleName(admin.roleId)}`}
            filters={[{ id: "role", label: "Role", options: roleOptions, get: (admin) => admin.roleId }]}
            exportName="vylo-administrators"
            onRowClick={(admin) => setViewId(admin.id)}
            empty={{ title: "No administrators match", description: "Adjust your search or create an administrator." }}
            rowActions={[
              { label: "View", onSelect: (admin) => setViewId(admin.id) },
              {
                label: "Edit",
                onSelect: (admin) =>
                  setEditing({
                    id: admin.id,
                    values: { name: admin.name, email: admin.email, title: admin.title, roleId: admin.roleId, twoFactor: admin.twoFactor },
                  }),
              },
              { label: "Suspend", hidden: (admin) => admin.status !== "active", onSelect: changeStatus },
              { label: "Reactivate", hidden: (admin) => admin.status === "active", onSelect: changeStatus },
              { label: "Reset 2FA", onSelect: resetTwoFactor },
              { label: "Remove", destructive: true, onSelect: remove },
            ]}
          />
        </TabsContent>
        <TabsContent value="invitations">
          <DataTable
            rows={invites}
            columns={inviteColumns}
            search={(invite) => `${invite.email} ${roleName(invite.roleId)}`}
            exportName="vylo-admin-invitations"
            empty={{ title: "No invitations", description: "Invite a teammate to manage VYLO." }}
            rowActions={[
              {
                label: "Resend",
                hidden: (invite) => invite.status !== "pending",
                onSelect: (invite) => {
                  actions.update(
                    "invites",
                    invite.id,
                    { sentAt: new Date().toISOString() },
                    { summary: "Resent administrator invitation (preview)" },
                  );
                  toast.success("Invitation resent in this preview");
                },
              },
              {
                label: "Revoke",
                destructive: true,
                hidden: (invite) => invite.status !== "pending",
                onSelect: (invite) =>
                  confirm({
                    title: "Revoke invitation?",
                    description: `Cancel the invitation for ${invite.email}.`,
                    destructive: true,
                    confirmLabel: "Revoke invitation",
                    onConfirm: () => {
                      actions.update("invites", invite.id, { status: "revoked" });
                      toast.success("Invitation revoked");
                    },
                  }),
              },
              { label: "Mark accepted", hidden: (invite) => invite.status !== "pending", onSelect: accept },
            ]}
          />
        </TabsContent>
        <TabsContent value="activity">
          <DataTable
            rows={auditLogs}
            columns={activityColumns}
            search={(event) => `${event.summary} ${event.recordLabel} ${event.recordId}`}
            date={(event) => event.at}
            initialSort={{ id: "at", desc: true }}
            exportName="vylo-admin-activity"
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
            ]}
          />
        </TabsContent>
      </Tabs>

      {editing && (
        <FormModal
          open
          onOpenChange={(open) => {
            if (!open) setEditing(null);
          }}
          title={editing.id ? "Edit administrator" : "Create admin account"}
          fields={fields}
          initial={editing.values}
          onSubmit={saveAccount}
        />
      )}
      <FormModal
        open={inviting}
        onOpenChange={setInviting}
        title="Invite admin"
        description="Invitations are simulated locally; no email is sent."
        fields={inviteFields}
        initial={inviteInitial}
        onSubmit={(values) => {
          const email = values.email.trim().toLowerCase();
          if (emailTaken(email)) return "An administrator already uses this email.";
          if (invites.some((invite) => invite.status === "pending" && invite.email.trim().toLowerCase() === email))
            return "A pending invitation already exists for this email.";
          if (!roles.some((role) => role.id === values.roleId)) return "Select an existing role.";
          actions.create("invites", {
            id: newId("INV"),
            email,
            roleId: values.roleId,
            invitedBy: db.currentAdminId,
            sentAt: new Date().toISOString(),
            status: "pending",
          });
          setInviting(false);
          toast.success("Administrator invitation created");
          return undefined;
        }}
      />

      <DetailSheet
        open={Boolean(view)}
        onOpenChange={(open) => {
          if (!open) setViewId(null);
        }}
        title={view?.name ?? "Administrator"}
        subtitle={view?.email}
        tabs={
          view
            ? [
                {
                  value: "profile",
                  label: "Profile",
                  content: (
                    <dl className="space-y-4 text-sm">
                      <div>
                        <dt className="text-muted-foreground">Title</dt>
                        <dd>{view.title || "—"}</dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Role</dt>
                        <dd>{rolePill(view.roleId)}</dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Status</dt>
                        <dd>
                          <StatusBadge value={view.status} />
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Two-factor authentication</dt>
                        <dd>{view.twoFactor ? "Enabled" : "Not enabled"}</dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Last active</dt>
                        <dd>{view.lastActiveAt ? fmtDateTime(view.lastActiveAt) : "Never"}</dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Created</dt>
                        <dd>{fmtDateTime(view.createdAt)}</dd>
                      </div>
                    </dl>
                  ),
                },
                {
                  value: "permissions",
                  label: "Permissions",
                  content: (
                    <div className="space-y-3">
                      <p className="text-sm text-muted-foreground">Permissions inherited from {roleName(view.roleId)}.</p>
                      {MODULES.map((module) => (
                        <div key={module.key} className="flex flex-wrap justify-between gap-2 border-b border-border py-2 text-sm">
                          <span>{module.title}</span>
                          <span className="text-muted-foreground">
                            {roles.find((role) => role.id === view.roleId)?.permissions[module.key]?.join(", ") || "No access"}
                          </span>
                        </div>
                      ))}
                    </div>
                  ),
                },
                {
                  value: "activity",
                  label: "Activity",
                  content: (
                    <Timeline
                      items={auditLogs
                        .filter((event) => event.adminId === view.id)
                        .sort((a, b) => b.at.localeCompare(a.at))
                        .map((event) => ({
                          id: event.id,
                          title: event.summary,
                          at: event.at,
                          body: `${event.module} · ${event.recordLabel || event.recordId}`,
                        }))}
                    />
                  ),
                },
              ]
            : []
        }
      />
    </>
  );
}
