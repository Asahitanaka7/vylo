// Staff account directory — the only place accounts are created.
// There is no public sign-up: a founder or admin issues the credentials here.
import { requireSupabase, supabase, supabaseConfigured } from "./supabase";
import type { AdminRole } from "./roles";

export interface AdminAccountRow {
  user_id: string;
  email: string;
  full_name: string;
  role: AdminRole;
  status: "active" | "suspended";
  created_at: string;
  last_sign_in_at: string | null;
}

export interface NewAccount {
  email: string;
  password: string;
  role: AdminRole;
  fullName?: string;
}

const fail = (message: string): never => {
  throw new Error(message);
};

/** Rows visible to the signed-in staff member. */
export async function listAccounts(): Promise<AdminAccountRow[]> {
  if (!supabaseConfigured) return [];
  const { data, error } = await requireSupabase().rpc("vlyo_admin_list");
  if (error) throw new Error(error.message);
  return (data ?? []) as AdminAccountRow[];
}

export async function createAccount(input: NewAccount): Promise<void> {
  const { error } = await requireSupabase().rpc("vlyo_admin_create", {
    p_email: input.email.trim().toLowerCase(),
    p_password: input.password,
    p_role: input.role,
    p_full_name: input.fullName ?? "",
  });
  if (error) throw new Error(error.message);
}

export async function updateAccount(
  userId: string,
  patch: { role?: AdminRole; status?: "active" | "suspended"; fullName?: string },
): Promise<void> {
  const { error } = await requireSupabase().rpc("vlyo_admin_update", {
    p_user_id: userId,
    p_role: patch.role ?? null,
    p_status: patch.status ?? null,
    p_full_name: patch.fullName ?? null,
  });
  if (error) throw new Error(error.message);
}

export async function resetAccountPassword(userId: string, password: string): Promise<void> {
  const { error } = await requireSupabase().rpc("vlyo_admin_set_password", {
    p_user_id: userId,
    p_password: password,
  });
  if (error) throw new Error(error.message);
}

export async function deleteAccount(userId: string): Promise<void> {
  const { error } = await requireSupabase().rpc("vlyo_admin_delete", { p_user_id: userId });
  if (error) throw new Error(error.message);
}

/** The signed-in staff member's own row (null when the account is not provisioned). */
export async function getOwnAccount(userId: string): Promise<AdminAccountRow | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("vlyo_admins")
    .select("user_id,email,full_name,role,status,created_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as AdminAccountRow | null) ?? null;
}

export function passwordProblem(password: string): string | null {
  if (password.length < 12) return "Password must be at least 12 characters.";
  if (!/[a-zA-Z]/.test(password)) return "Include at least one letter.";
  if (!/[0-9]/.test(password)) return "Include at least one number.";
  return null;
}

export { fail };
