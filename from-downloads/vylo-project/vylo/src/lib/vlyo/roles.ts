// Staff roles and their permissions.
//
// Accounts are created by hand (no public sign-up): a founder or admin issues an
// email + password and picks a role. The role decides which admin modules the
// person can open, and the database enforces the same hierarchy through the
// `vlyo_admins` table + RPC guards in Global.SQL.
import { MODULES } from "./modules";

export type AdminRole = "founder" | "admin" | "staff" | "support" | "viewer";

export const ROLE_LABELS: Record<AdminRole, string> = {
  founder: "Founder",
  admin: "Admin",
  staff: "Staff",
  support: "Support",
  viewer: "Viewer",
};

export const ROLE_DESCRIPTIONS: Record<AdminRole, string> = {
  founder: "Full control: every module, role definitions, account creation and deletion.",
  admin: "Runs the ecosystem and manages staff accounts. Cannot change role definitions.",
  staff: "Day-to-day content, products and community work. No account administration.",
  support: "Answers players: users, tickets, moderation and orders.",
  viewer: "Read-only oversight of the dashboard, analytics and system status.",
};

/** Higher rank wins: a person can only manage accounts below their own role. */
export const ROLE_RANK: Record<AdminRole, number> = {
  founder: 5,
  admin: 4,
  staff: 3,
  support: 2,
  viewer: 1,
};

export const ROLES: AdminRole[] = ["founder", "admin", "staff", "support", "viewer"];

const ALL_MODULES = MODULES.map((m) => m.key);

const ADMIN_MODULES = ALL_MODULES.filter((k) => k !== "roles");

const STAFF_MODULES = ALL_MODULES.filter(
  (k) => !["admins", "roles", "audit", "settings"].includes(k),
);

export const ROLE_MODULES: Record<AdminRole, string[]> = {
  founder: ALL_MODULES,
  admin: ADMIN_MODULES,
  staff: STAFF_MODULES,
  support: ["dashboard", "users", "support", "moderation", "bans", "orders", "payments", "status"],
  viewer: ["dashboard", "analytics", "reports", "status"],
};

/** Breakdown used by the roles matrix page: group → modules a role can open. */
export function roleModuleKeys(role: AdminRole): string[] {
  return ROLE_MODULES[role] ?? [];
}

export function roleCanAccess(role: AdminRole, moduleKey: string): boolean {
  return roleModuleKeys(role).includes(moduleKey);
}

/** Database role id used by the permissions matrix for each staff role. */
export const ROLE_IDS: Record<AdminRole, string> = {
  founder: "role-super",
  admin: "role-admin",
  staff: "role-content",
  support: "role-support",
  viewer: "role-viewer",
};

export const isAdminRole = (value: unknown): value is AdminRole =>
  typeof value === "string" && (ROLES as string[]).includes(value);

export const rankOf = (role: string): number => ROLE_RANK[role as AdminRole] ?? 0;

/** Accounts this role may create or manage (strictly below itself). */
export function assignableRoles(role: AdminRole): AdminRole[] {
  return ROLES.filter((r) => ROLE_RANK[r] < ROLE_RANK[role]);
}

export const capabilities = (role: AdminRole) => ({
  manageAdmins: ROLE_RANK[role] >= ROLE_RANK.admin,
  deleteAdmins: role === "founder",
  manageRoles: role === "founder",
  resetPasswords: ROLE_RANK[role] >= ROLE_RANK.admin,
});
