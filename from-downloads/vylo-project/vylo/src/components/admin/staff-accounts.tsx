// Staff sign-in accounts, backed by Supabase Auth + the vlyo_admins table.
//
// This is the only place accounts are created: there is no public sign-up.
// Every call goes through the SECURITY DEFINER functions in Global.SQL, which
// enforce the role hierarchy server-side (you can only manage roles below you).
import { useCallback, useEffect, useMemo, useState } from "react";
import { KeyRound, Plus, RefreshCw, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { Avatar, PageHeader, StatusBadge, btnPrimary, btnSoft } from "@/components/admin/ui";
import {
  DataTable,
  FormModal,
  MiniStat,
  StatStrip,
  useConfirm,
  type Column,
  type FieldDef,
} from "@/components/admin/kit";
import { useAuth } from "@/lib/vlyo/auth";
import {
  createAccount,
  deleteAccount,
  listAccounts,
  passwordProblem,
  resetAccountPassword,
  updateAccount,
  type AdminAccountRow,
} from "@/lib/vlyo/accounts";
import { ROLES, ROLE_LABELS, ROLE_RANK, assignableRoles, type AdminRole } from "@/lib/vlyo/roles";
import { fmtDateTime } from "@/lib/vlyo/format";

interface Row extends AdminAccountRow {
  id: string;
}

const toRow = (account: AdminAccountRow): Row => ({ ...account, id: account.user_id });

const rolePill = (role: AdminRole) => (
  <span className="inline-flex whitespace-nowrap rounded-full border border-border px-2 py-1 text-xs">
    {ROLE_LABELS[role]}
  </span>
);

export function StaffAccountsPanel() {
  const auth = useAuth();
  const confirm = useConfirm();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [resetting, setResetting] = useState<Row | null>(null);

  const canManage = auth.caps.manageAdmins;
  const roles = useMemo(() => (auth.role ? assignableRoles(auth.role) : []), [auth.role]);
  // FormModal resets its values whenever `initial` changes identity.
  const createInitial = useMemo(
    () => ({
      fullName: "",
      email: "",
      role: roles[roles.length - 1] ?? ("viewer" as AdminRole),
      password: "",
      confirm: "",
    }),
    [roles],
  );
  const resetInitial = useMemo(() => ({ password: "", confirm: "" }), []);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const list = await listAccounts();
      setRows(list.map(toRow));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load staff accounts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  /** Roles this account may be granted or edited by the signed-in staff member. */
  const manageable = (row: Row) => {
    if (!auth.role) return false;
    if (row.user_id === auth.session?.user.id) return true;
    if (!canManage) return false;
    return ROLE_RANK[row.role] < ROLE_RANK[auth.role];
  };

  const createFields: FieldDef<{
    fullName: string;
    email: string;
    role: AdminRole;
    password: string;
    confirm: string;
  }>[] = [
    { name: "fullName", label: "Full name", required: true },
    { name: "email", label: "Email", type: "email", required: true, placeholder: "name@vylo.gg" },
    {
      name: "role",
      label: "Role",
      type: "select",
      required: true,
      options: roles.map((role) => ({ value: role, label: ROLE_LABELS[role] })),
    },
    {
      name: "password",
      label: "Initial password",
      type: "password",
      required: true,
      hint: "At least 12 characters with a letter and a number. Share it privately; no invitation email is sent.",
    },
    { name: "confirm", label: "Repeat password", type: "password", required: true },
  ];

  const submitCreate = (values: {
    fullName: string;
    email: string;
    role: AdminRole;
    password: string;
    confirm: string;
  }): string | undefined => {
    const email = values.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Enter a valid email address.";
    if (rows.some((row) => row.email.toLowerCase() === email))
      return "An account already exists for this email.";
    if (!roles.includes(values.role)) return "Pick a role below your own.";
    const problem = passwordProblem(values.password);
    if (problem) return problem;
    if (values.password !== values.confirm) return "The two passwords do not match.";

    void (async () => {
      try {
        await createAccount({
          email,
          password: values.password,
          role: values.role,
          fullName: values.fullName.trim(),
        });
        toast.success(`${email} can now sign in.`);
        setCreating(false);
        await refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Could not create the account.");
      }
    })();
    return undefined;
  };

  const submitReset = (values: { password: string; confirm: string }): string | undefined => {
    if (!resetting) return undefined;
    const problem = passwordProblem(values.password);
    if (problem) return problem;
    if (values.password !== values.confirm) return "The two passwords do not match.";
    const target = resetting;
    void (async () => {
      try {
        await resetAccountPassword(target.user_id, values.password);
        toast.success(`Password updated for ${target.email}.`);
        setResetting(null);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Could not update the password.");
      }
    })();
    return undefined;
  };

  const toggleStatus = (row: Row) => {
    const suspend = row.status === "active";
    confirm({
      title: `${suspend ? "Suspend" : "Reactivate"} ${row.email}?`,
      description: suspend
        ? "They are signed out and cannot open the admin panel."
        : "They can sign in again immediately.",
      destructive: suspend,
      confirmLabel: suspend ? "Suspend account" : "Reactivate account",
      onConfirm: async () => {
        try {
          await updateAccount(row.user_id, { status: suspend ? "suspended" : "active" });
          toast.success(suspend ? "Account suspended" : "Account reactivated");
          await refresh();
        } catch (err) {
          toast.error(err instanceof Error ? err.message : "Could not change the account.");
        }
      },
    });
  };

  const remove = (row: Row) => {
    confirm({
      title: `Delete ${row.email}?`,
      description:
        "The sign-in account is deleted permanently. Their content stays in the database.",
      destructive: true,
      confirmLabel: "Delete account",
      onConfirm: async () => {
        try {
          await deleteAccount(row.user_id);
          toast.success("Account deleted");
          await refresh();
        } catch (err) {
          toast.error(err instanceof Error ? err.message : "Could not delete the account.");
        }
      },
    });
  };

  const columns: Column<Row>[] = [
    {
      id: "account",
      header: "Staff member",
      cell: (row) => (
        <div className="flex items-center gap-3">
          <Avatar name={row.full_name || row.email} />
          <div>
            <p className="font-medium">{row.full_name || row.email.split("@")[0]}</p>
            <p className="text-xs text-muted-foreground">{row.email}</p>
          </div>
        </div>
      ),
      sort: (row) => row.full_name || row.email,
      csv: (row) => `${row.full_name} <${row.email}>`,
    },
    {
      id: "role",
      header: "Role",
      cell: (row) => rolePill(row.role),
      sort: (row) => ROLE_RANK[row.role],
      csv: (row) => ROLE_LABELS[row.role],
    },
    {
      id: "status",
      header: "Status",
      cell: (row) => <StatusBadge value={row.status} />,
      sort: (row) => row.status,
    },
    {
      id: "lastSignIn",
      header: "Last sign-in",
      cell: (row) => (row.last_sign_in_at ? fmtDateTime(row.last_sign_in_at) : "Never"),
      sort: (row) => row.last_sign_in_at ?? "",
    },
    {
      id: "created",
      header: "Created",
      cell: (row) => fmtDateTime(row.created_at),
      sort: (row) => row.created_at,
    },
  ];

  return (
    <>
      <PageHeader
        title="Admin management"
        sub="Issue sign-in accounts for VYLO staff. There is no public sign-up."
        actions={
          <div className="flex flex-wrap gap-2">
            <button className={btnSoft} onClick={() => void refresh()} disabled={loading}>
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh
            </button>
            {canManage && (
              <button className={btnPrimary} onClick={() => setCreating(true)}>
                <Plus className="h-4 w-4" /> Create staff account
              </button>
            )}
          </div>
        }
      />
      <StatStrip>
        <MiniStat label="Accounts" value={rows.length} />
        <MiniStat
          label="Active"
          value={rows.filter((row) => row.status === "active").length}
          tone="good"
        />
        <MiniStat
          label="Suspended"
          value={rows.filter((row) => row.status === "suspended").length}
        />
        <MiniStat label="Founders" value={rows.filter((row) => row.role === "founder").length} />
      </StatStrip>

      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-medium">Could not load staff accounts</p>
            <p className="text-muted-foreground">{error}</p>
          </div>
        </div>
      )}

      {!canManage && (
        <p className="mb-4 rounded-xl border border-border bg-surface-2/60 p-3 text-sm text-muted-foreground">
          Your role can view this directory but not create or change accounts. Ask a founder or
          admin.
        </p>
      )}

      <DataTable
        rows={rows}
        columns={columns}
        search={(row) => `${row.full_name} ${row.email} ${ROLE_LABELS[row.role]} ${row.status}`}
        exportName="vylo-staff-accounts"
        empty={{
          title: loading ? "Loading accounts…" : "No staff accounts",
          description: "Create the first account to let someone sign in.",
        }}
        filters={[
          {
            id: "role",
            label: "Role",
            options: ROLES.map((role) => ({ value: role, label: ROLE_LABELS[role] })),
            get: (row) => row.role,
          },
        ]}
        rowActions={[
          {
            label: "Reset password",
            hidden: (row) => !(auth.caps.resetPasswords && manageable(row)),
            onSelect: (row) => setResetting(row),
          },
          {
            label: "Suspend",
            hidden: (row) =>
              row.status !== "active" || row.user_id === auth.session?.user.id || !manageable(row),
            onSelect: toggleStatus,
          },
          {
            label: "Reactivate",
            hidden: (row) => row.status === "active" || !manageable(row),
            onSelect: toggleStatus,
          },
          {
            label: "Delete",
            destructive: true,
            hidden: (row) =>
              !auth.caps.deleteAdmins || row.user_id === auth.session?.user.id || !manageable(row),
            onSelect: remove,
          },
        ]}
      />

      <FormModal
        open={creating}
        onOpenChange={setCreating}
        title="Create staff account"
        description="They sign in with this email and initial password at /admin. No invitation email is sent."
        fields={createFields}
        initial={createInitial}
        submitLabel="Create account"
        onSubmit={submitCreate}
      />

      {resetting && (
        <FormModal
          open
          onOpenChange={(open) => {
            if (!open) setResetting(null);
          }}
          title={`Reset password for ${resetting.email}`}
          description="The new password works immediately; the old one stops working."
          fields={[
            { name: "password", label: "New password", type: "password", required: true },
            { name: "confirm", label: "Repeat password", type: "password", required: true },
          ]}
          initial={resetInitial}
          submitLabel="Update password"
          onSubmit={submitReset}
        />
      )}

      <p className="mt-6 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
        <KeyRound className="h-3.5 w-3.5" /> Passwords are stored (hashed) by Supabase Auth — never
        in this app.
      </p>
    </>
  );
}
