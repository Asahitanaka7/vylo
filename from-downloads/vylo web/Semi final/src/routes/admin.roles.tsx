import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { adminHead } from "@/lib/admin-meta";
import { MODULES, MODULE_GROUPS } from "@/lib/vlyo/modules";
import { newId, useActions, useDB } from "@/lib/vlyo/store";
import { PERMISSION_ACTIONS, type AdminAccount, type PermissionAction, type Role } from "@/lib/vlyo/types";
import { AdminCell, DataTable, FormModal, useConfirm, useRecordIntent, type Column, type FieldDef } from "@/components/admin/kit";
import { PageHeader, Panel, StatusBadge, btnPrimary, btnSoft, inputCls } from "@/components/admin/ui";
import { Checkbox } from "@/components/ui/checkbox";

export const Route = createFileRoute("/admin/roles")({
  head: () => adminHead("Roles & permissions", "Configure VLYO module permissions and manage administrator role assignments."),
  component: RolesPage,
});

type RoleForm = {
  name: string;
  description: string;
  color: number;
  copyFrom: string;
};

function RolesPage() {
  const { roles, admins } = useDB();
  const actions = useActions();
  const confirm = useConfirm();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = roles.find((role) => role.id === selectedId) ?? roles[0];
  const [draft, setDraft] = useState<{
    roleId: string;
    permissions: Role["permissions"];
  } | null>(null);
  const [form, setForm] = useState<{
    id: string | null;
    values: RoleForm;
  } | null>(null);

  const permissions = selected && draft?.roleId === selected.id ? draft.permissions : (selected?.permissions ?? {});
  const dirty = Boolean(selected && draft?.roleId === selected.id && JSON.stringify(permissions) !== JSON.stringify(selected.permissions));
  const locked = selected?.name === "Super Admin";

  const create = () =>
    setForm({
      id: null,
      values: { name: "", description: "", color: 260, copyFrom: "" },
    });

  const selectRole = (id: string) => {
    const apply = () => {
      setSelectedId(id);
      setDraft(null);
    };
    if (!dirty) {
      apply();
      return;
    }
    confirm({
      title: "Discard unsaved permissions?",
      description: "Switching roles will discard your permission changes.",
      confirmLabel: "Discard and switch",
      destructive: true,
      onConfirm: () => {
        apply();
        toast.success("Unsaved permission changes discarded");
      },
    });
  };

  useRecordIntent("roles", { onOpen: selectRole, onCreate: create });

  const roleOptions = roles.map((role) => ({ value: role.id, label: role.name }));
  const fields: FieldDef<RoleForm>[] = [
    { name: "name", label: "Role name", required: true },
    { name: "description", label: "Description", type: "textarea" },
    { name: "color", label: "Color hue", type: "color", min: 0, max: 360 },
    {
      name: "copyFrom",
      label: "Copy permissions from",
      type: "select",
      options: [{ value: "", label: "No permissions" }, ...roleOptions],
      hidden: () => Boolean(form?.id),
    },
  ];

  const has = (module: string, action: PermissionAction) => (permissions[module] ?? []).includes(action);

  const setPermissions = (keys: string[], action: PermissionAction | "all", checked: boolean) => {
    if (!selected || locked) return;
    const next: Role["permissions"] = { ...permissions };
    for (const key of keys) {
      let current = [...(next[key] ?? [])];
      if (action === "all") {
        current = checked ? [...PERMISSION_ACTIONS] : [];
      } else if (action === "view" && !checked) {
        current = [];
      } else if (checked) {
        current = Array.from(new Set<PermissionAction>([...current, "view", action]));
      } else {
        current = current.filter((item) => item !== action);
      }
      next[key] = PERMISSION_ACTIONS.filter((item) => current.includes(item));
    }
    setDraft({ roleId: selected.id, permissions: next });
  };

  const allChecked = (keys: string[], action?: PermissionAction) =>
    keys.length > 0 && keys.every((key) => (action ? has(key, action) : PERMISSION_ACTIONS.every((item) => has(key, item))));

  const discard = () =>
    confirm({
      title: "Discard permission changes?",
      description: "Restore the selected role's saved permissions.",
      destructive: true,
      confirmLabel: "Discard changes",
      onConfirm: () => {
        setDraft(null);
        toast.success("Permission changes discarded");
      },
    });

  const remove = () => {
    if (!selected || selected.system) return;
    const count = admins.filter((admin) => admin.roleId === selected.id).length;
    if (count) {
      toast.error(`Cannot delete this role: ${count} administrator${count === 1 ? " is" : "s are"} assigned.`);
      return;
    }
    confirm({
      title: `Delete ${selected.name}?`,
      description: "Permanently remove this custom role from the preview.",
      destructive: true,
      confirmLabel: "Delete custom role",
      onConfirm: () => {
        const latestCount = actions.getState().admins.filter((admin) => admin.roleId === selected.id).length;
        if (latestCount) {
          toast.error(`Cannot delete this role: ${latestCount} administrators are assigned.`);
          return;
        }
        actions.remove("roles", selected.id);
        setSelectedId(null);
        setDraft(null);
        toast.success("Custom role deleted");
      },
    });
  };

  const changeMemberRole = (admin: AdminAccount, roleId: string) => {
    if (roleId === admin.roleId) return;
    const before = roles.find((role) => role.id === admin.roleId);
    const next = roles.find((role) => role.id === roleId);
    if (!next) return;
    if (before?.name === "Super Admin" && admins.filter((item) => item.roleId === before.id).length <= 1) {
      toast.error("The last Super Admin cannot be reassigned.");
      return;
    }
    confirm({
      title: `Change role for ${admin.name}?`,
      description: `Assign ${next.name}. The new permissions take effect immediately.`,
      confirmLabel: "Change role",
      onConfirm: () => {
        actions.update("admins", admin.id, { roleId }, { summary: `Changed administrator role to ${next.name}` });
        toast.success(`${admin.name} assigned to ${next.name}`);
      },
    });
  };

  const membersColumns: Column<AdminAccount>[] = [
    { id: "admin", header: "Administrator", cell: (admin) => <AdminCell adminId={admin.id} />, sort: (admin) => admin.name },
    { id: "email", header: "Email", cell: (admin) => admin.email, sort: (admin) => admin.email },
    { id: "status", header: "Status", cell: (admin) => <StatusBadge value={admin.status} />, csv: (admin) => admin.status },
    {
      id: "role",
      header: "Change role",
      cell: (admin) => (
        <select
          className={inputCls}
          aria-label={`Role for ${admin.name}`}
          value={admin.roleId}
          onChange={(event) => changeMemberRole(admin, event.target.value)}
        >
          {roles.map((role) => (
            <option key={role.id} value={role.id}>
              {role.name}
            </option>
          ))}
        </select>
      ),
      csv: (admin) => roles.find((role) => role.id === admin.roleId)?.name ?? admin.roleId,
    },
  ];

  return (
    <>
      <PageHeader
        title="Roles & permissions"
        sub="Control access across all 30 VLYO administration modules."
        actions={
          <button className={btnPrimary} onClick={create}>
            Create custom role
          </button>
        }
      />
      <div className="grid gap-6 xl:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="space-y-3" aria-label="Roles">
          {roles.map((role) => (
            <button
              key={role.id}
              type="button"
              aria-pressed={selected?.id === role.id}
              className={`w-full rounded-2xl border bg-card-premium p-4 text-left ${selected?.id === role.id ? "border-primary" : "border-border"}`}
              onClick={() => selectRole(role.id)}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold" style={{ color: `oklch(0.75 0.16 ${role.color})` }}>
                  {role.name}
                </span>
                {role.system && <StatusBadge value="System" />}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">{role.description}</p>
              <p className="mt-3 text-xs">{admins.filter((admin) => admin.roleId === role.id).length} members</p>
            </button>
          ))}
        </aside>

        <div className="min-w-0 space-y-6">
          {selected ? (
            <>
              <Panel title={selected.name}>
                <div className="space-y-5 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm text-muted-foreground">{selected.description}</p>
                      {dirty && (
                        <p role="status" className="mt-1 text-xs text-chart-3">
                          Unsaved permission changes
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        className={btnSoft}
                        onClick={() =>
                          setForm({
                            id: null,
                            values: {
                              name: `${selected.name} copy`,
                              description: selected.description,
                              color: selected.color,
                              copyFrom: selected.id,
                            },
                          })
                        }
                      >
                        Duplicate role
                      </button>
                      {!locked && (
                        <button
                          className={btnSoft}
                          onClick={() =>
                            setForm({
                              id: selected.id,
                              values: { name: selected.name, description: selected.description, color: selected.color, copyFrom: "" },
                            })
                          }
                        >
                          Edit role
                        </button>
                      )}
                      {!selected.system && (
                        <button className={btnSoft} onClick={remove}>
                          Delete custom role
                        </button>
                      )}
                    </div>
                  </div>
                  {locked && (
                    <p className="rounded-xl border border-border p-3 text-sm text-muted-foreground">
                      Super Admin is locked. Its full-access permissions cannot be changed.
                    </p>
                  )}
                  <div className="relative overflow-x-auto">
                    <table className="w-full min-w-[620px] text-sm">
                      <thead>
                        <tr className="border-b border-border text-left">
                          <th className="p-3">Module</th>
                          <th className="p-3">All</th>
                          {PERMISSION_ACTIONS.map((action) => (
                            <th key={action} className="p-3">
                              <label className="flex items-center gap-2 capitalize">
                                <Checkbox
                                  disabled={locked}
                                  checked={allChecked(
                                    MODULES.map((module) => module.key),
                                    action,
                                  )}
                                  onCheckedChange={(checked) =>
                                    setPermissions(
                                      MODULES.map((module) => module.key),
                                      action,
                                      checked === true,
                                    )
                                  }
                                  aria-label={`Select ${action} for every module`}
                                />
                                {action}
                              </label>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      {MODULE_GROUPS.map((group) => {
                        const modules = MODULES.filter((module) => module.group === group);
                        const keys = modules.map((module) => module.key);
                        return (
                          <tbody key={group}>
                            <tr className="border-b border-border bg-muted/30">
                              <th colSpan={6} className="p-3 text-left">
                                <label className="flex items-center gap-3">
                                  <Checkbox
                                    disabled={locked}
                                    checked={allChecked(keys)}
                                    onCheckedChange={(checked) => setPermissions(keys, "all", checked === true)}
                                    aria-label={`All permissions for ${group}`}
                                  />
                                  {group}
                                </label>
                              </th>
                            </tr>
                            {modules.map((module) => (
                              <tr key={module.key} className="border-b border-border">
                                <td className="p-3">{module.title}</td>
                                <td className="p-3">
                                  <Checkbox
                                    disabled={locked}
                                    checked={allChecked([module.key])}
                                    onCheckedChange={(checked) => setPermissions([module.key], "all", checked === true)}
                                    aria-label={`All permissions for ${module.title}`}
                                  />
                                </td>
                                {PERMISSION_ACTIONS.map((action) => (
                                  <td key={action} className="p-3">
                                    <Checkbox
                                      disabled={locked}
                                      checked={has(module.key, action)}
                                      onCheckedChange={(checked) => setPermissions([module.key], action, checked === true)}
                                      aria-label={`${action} ${module.title}`}
                                    />
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        );
                      })}
                    </table>
                  </div>
                  {!locked && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        className={btnPrimary}
                        disabled={!dirty}
                        onClick={() => {
                          actions.update("roles", selected.id, { permissions });
                          setDraft(null);
                          toast.success("Role permissions saved");
                        }}
                      >
                        Save permissions
                      </button>
                      <button className={btnSoft} disabled={!dirty} onClick={discard}>
                        Discard
                      </button>
                    </div>
                  )}
                </div>
              </Panel>
              <DataTable
                title="Role members"
                rows={admins.filter((admin) => admin.roleId === selected.id)}
                columns={membersColumns}
                search={(admin) => `${admin.name} ${admin.email}`}
                exportName="vlyo-role-members"
                empty={{ title: "No members assigned", description: "Assign this role from an administrator's profile." }}
              />
            </>
          ) : (
            <p className="rounded-2xl border border-border p-6 text-muted-foreground">Create a role to configure module access.</p>
          )}
        </div>
      </div>

      {form && (
        <FormModal
          open
          onOpenChange={(open) => {
            if (!open) setForm(null);
          }}
          title={form.id ? "Edit role" : "Create custom role"}
          initial={form.values}
          fields={fields}
          onSubmit={(values) => {
            const name = values.name.trim();
            if (roles.some((role) => role.id !== form.id && role.name.trim().toLowerCase() === name.toLowerCase()))
              return "A role with this name already exists.";
            if (!Number.isFinite(values.color) || values.color < 0 || values.color > 360) return "Color hue must be between 0 and 360.";
            if (form.id) {
              actions.update("roles", form.id, { name, description: values.description.trim(), color: values.color });
              toast.success("Role updated");
            } else {
              const source = roles.find((role) => role.id === values.copyFrom);
              const id = newId("ROLE");
              actions.create("roles", {
                id,
                name,
                description: values.description.trim(),
                color: values.color,
                system: false,
                permissions: Object.fromEntries(MODULES.map((module) => [module.key, [...(source?.permissions[module.key] ?? [])]])),
              });
              if (!dirty) {
                setSelectedId(id);
                setDraft(null);
              }
              toast.success("Custom role created");
            }
            setForm(null);
            return undefined;
          }}
        />
      )}
    </>
  );
}
