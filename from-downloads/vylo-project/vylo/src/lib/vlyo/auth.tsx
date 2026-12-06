// Admin authentication + authorisation — Supabase Auth (email + password).
//
// There is NO sign-up. Accounts are issued by a founder/admin (Admin → Admin
// management); the `vlyo_admins` row decides the role, and the role decides
// which modules open. Suspended or unprovisioned accounts are signed out and
// told to contact a founder — the database refuses them anyway (RLS).
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase, supabaseConfigured } from "./supabase";
import { getOwnAccount, type AdminAccountRow } from "./accounts";
import { capabilities, roleCanAccess, type AdminRole } from "./roles";

export type AccessError = "suspended" | "not_provisioned" | "profile_failed" | null;

export interface AuthApi {
  configured: boolean;
  loading: boolean;
  session: Session | null;
  email: string | null;
  account: AdminAccountRow | null;
  role: AdminRole | null;
  accessError: AccessError;
  isFounder: boolean;
  isManager: boolean;
  caps: ReturnType<typeof capabilities>;
  can: (moduleKey: string) => boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  changePassword: (password: string) => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthApi | null>(null);

/** Local preview without Supabase runs as the founder on demo data. */
const DEMO_ROLE: AdminRole = "founder";

export function VlyoAuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [account, setAccount] = useState<AdminAccountRow | null>(null);
  const [accessError, setAccessError] = useState<AccessError>(null);
  const [verifying, setVerifying] = useState(false);
  const [booting, setBooting] = useState(supabaseConfigured);

  const loadAccount = useCallback(async (next: Session | null) => {
    if (!supabaseConfigured) {
      setAccount(null);
      setAccessError(null);
      return;
    }
    if (!next) {
      setAccount(null);
      setAccessError(null);
      return;
    }
    setVerifying(true);
    try {
      const row = await getOwnAccount(next.user.id);
      if (!row) {
        setAccessError("not_provisioned");
        setAccount(null);
        await supabase?.auth.signOut();
      } else if (row.status !== "active") {
        setAccessError("suspended");
        setAccount(null);
        await supabase?.auth.signOut();
      } else {
        setAccount(row);
        setAccessError(null);
      }
    } catch {
      setAccessError("profile_failed");
    } finally {
      setVerifying(false);
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      setBooting(false);
      return;
    }
    let mounted = true;
    void supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      await loadAccount(data.session);
      if (mounted) setBooting(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      if (!mounted) return;
      setSession(next);
      void loadAccount(next);
    });
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [loadAccount]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) throw new Error("Supabase is not configured.");
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw new Error(error.message);
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  }, []);

  const changePassword = useCallback(async (password: string) => {
    if (!supabase) throw new Error("Supabase is not configured.");
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw new Error(error.message);
  }, []);

  const role: AdminRole | null = supabaseConfigured ? account?.role ?? null : import.meta.env.DEV ? DEMO_ROLE : null;

  const api = useMemo<AuthApi>(
    () => ({
      configured: supabaseConfigured,
      loading: booting || verifying,
      session,
      email: session?.user.email ?? null,
      account,
      role,
      accessError,
      isFounder: role === "founder",
      isManager: role === "founder" || role === "admin",
      caps: capabilities(role ?? "viewer"),
      can: (moduleKey: string) => (role ? roleCanAccess(role, moduleKey) : false),
      signIn,
      signOut,
      changePassword,
      refresh: () => loadAccount(session),
    }),
    [booting, verifying, session, account, role, accessError, signIn, signOut, changePassword, loadAccount],
  );

  return <AuthContext.Provider value={api}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthApi {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <VlyoAuthProvider>");
  return ctx;
}
