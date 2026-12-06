import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CloudCheck, CloudOff, CloudUpload, ExternalLink, LogOut, Menu, X } from "lucide-react";
import { BrandLogo } from "@/components/logo";
import { GlobalTools } from "@/components/admin/global-tools";
import { ConfirmProvider } from "@/components/admin/kit";
import { AccountPasswordDialog } from "@/components/admin/account-dialog";
import { AdminAuthLoading, AdminLogin } from "@/components/admin/login-screen";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { useAuth } from "@/lib/vlyo/auth";
import { VlyoStoreProvider, useDB, useSync } from "@/lib/vlyo/store";
import { MODULES, MODULE_GROUPS } from "@/lib/vlyo/modules";
import { ROLE_IDS, ROLE_LABELS } from "@/lib/vlyo/roles";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin — VYLO" },
      { name: "description", content: "VYLO ecosystem management dashboard for users, products, servers, esports, store and website." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Admin — VYLO" },
      { property: "og:description", content: "VYLO ecosystem management dashboard." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminLayout,
});

/** Banner shown when the database cannot be reached (schema missing, RLS, offline). */
function BackendAlert() {
  const sync = useSync();
  if (!sync || sync.mode !== "supabase" || sync.status !== "error") return null;
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 border-b border-destructive/40 bg-destructive/10 px-4 py-2.5 text-xs sm:px-6">
      <span className="flex-1 text-destructive-foreground">
        Could not reach the VYLO database: {sync.error}
      </span>
      <button onClick={sync.retry} className="rounded-full border border-border px-3 py-1 font-medium transition-colors hover:bg-foreground/10">
        Retry
      </button>
    </div>
  );
}

/** Small counters shown next to sidebar items that need attention. */
function useBadges(): Record<string, number> {
  // Selectors return primitives so the store subscription stays stable.
  const moderation = useDB((db) => db.modCases.filter((m) => m.status === "open").length);
  const bans = useDB((db) => db.appeals.filter((a) => a.status === "pending").length);
  const support = useDB((db) => db.tickets.filter((t) => t.status === "open").length);
  const status = useDB((db) => db.alerts.filter((a) => a.status === "open").length);
  return { moderation, bans, support, status };
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const badges = useBadges();
  const auth = useAuth();
  return (
    <div className="flex h-full flex-col">
      <Link to="/admin" onClick={onNavigate} className="flex h-16 shrink-0 items-center gap-2.5 px-5">
        <BrandLogo />
        <span className="font-display text-lg font-semibold tracking-[0.06em]">VYLO</span>
        <span className="rounded-md border border-border bg-surface-2 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Admin</span>
      </Link>
      <nav aria-label="Admin modules" className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
        {MODULE_GROUPS.map((group) => {
          const items = MODULES.filter((m) => m.group === group && auth.can(m.key));
          if (!items.length) return null;
          return (
          <div key={group}>
            <p className="px-3 pb-2 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground/70">{group}</p>
            <ul className="space-y-0.5">
              {items.map((m) => {
                const active = m.path === "/admin" ? path === "/admin" || path === "/admin/" : path === m.path || path.startsWith(`${m.path}/`);
                const count = badges[m.key] ?? 0;
                return (
                  <li key={m.key}>
                    <Link to={m.path} onClick={onNavigate} aria-current={active ? "page" : undefined}
                      className={`group relative flex h-10 items-center gap-3 rounded-xl px-3 text-sm transition-colors ${active ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-foreground/5 hover:text-foreground"}`}>
                      {active && <span className="absolute bottom-2 left-0 top-2 w-[3px] rounded-full bg-brand-gradient" />}
                      <m.icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.7} />
                      <span className="flex-1 truncate">{m.title}</span>
                      {count > 0 && <span className="rounded-full bg-brand-2/20 px-1.5 text-[10px] font-medium tabular-nums text-brand-2">{count}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
          );
        })}
      </nav>
      <BackendCard />
    </div>
  );
}

/** Live database status + signed-in account for the sidebar footer. */
function BackendCard() {
  const auth = useAuth();
  const sync = useSync();
  const state = !auth.configured
    ? { label: "Local demo data", tone: "text-muted-foreground", icon: CloudOff, hint: "Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env to save changes." }
    : sync?.status === "loading"
      ? { label: "Connecting to database…", tone: "text-muted-foreground", icon: CloudUpload, hint: "Loading your records from Supabase." }
      : sync?.status === "error"
        ? { label: "Save failed", tone: "text-destructive-foreground", icon: CloudOff, hint: sync.error ?? "The last change was rolled back." }
        : sync?.pending
          ? { label: "Saving…", tone: "text-brand-2", icon: CloudUpload, hint: "Writing to Supabase." }
          : { label: "All changes saved", tone: "text-brand-2", icon: CloudCheck, hint: sync?.lastSavedAt ? `Last save ${new Date(sync.lastSavedAt).toLocaleTimeString()}` : "Every edit is stored in Supabase." };
  const Icon = state.icon;
  return (
    <div className="m-3 shrink-0 rounded-2xl border border-border bg-card-premium p-4">
      <p className={`flex items-center gap-1.5 text-sm font-medium ${state.tone}`}>
        <Icon className="h-4 w-4" /> {state.label}
      </p>
      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{state.hint}</p>
      {auth.configured && auth.email && (
        <div className="mt-3 border-t border-border pt-2.5">
          <p className="truncate text-xs text-muted-foreground" title={auth.email}>{auth.email}</p>
          {auth.role && (
            <p className="mt-1 inline-flex rounded-full border border-border px-2 py-0.5 text-[10px] uppercase tracking-wider text-brand-2">
              {ROLE_LABELS[auth.role]}
            </p>
          )}
        </div>
      )}
      <div className="mt-2 flex items-center justify-between gap-2">
        <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-2 hover:underline">
          View website <ExternalLink className="h-3 w-3" />
        </Link>
        {auth.configured && auth.session && (
          <button onClick={() => void auth.signOut()} className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground">
            <LogOut className="h-3 w-3" /> Sign out
          </button>
        )}
      </div>
    </div>
  );
}

/** Signed in but not allowed in: suspended or never provisioned. */
function AccessDenied({ reason }: { reason: "suspended" | "not_provisioned" | "profile_failed" }) {
  const auth = useAuth();
  const copy = {
    suspended: "This account is suspended. A founder can reactivate it from Admin management.",
    not_provisioned: "Your sign-in worked, but this account has no VYLO staff role. Ask a founder to issue you access.",
    profile_failed: "We could not verify your staff role. Check your connection and try again.",
  }[reason];
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md rounded-3xl glass p-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-2">Admin access</p>
        <h1 className="mt-3 font-display text-2xl font-semibold">Access not available</h1>
        <p className="mt-2 text-sm text-muted-foreground">{copy}</p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Button onClick={() => void auth.signOut()} className="rounded-full btn-brand text-sm font-semibold">Sign out</Button>
          <Button onClick={() => void auth.refresh()} variant="ghost" className="rounded-full border border-border text-sm">Try again</Button>
        </div>
      </div>
    </div>
  );
}

function NoModuleAccess({ title }: { title: string }) {
  return (
    <div className="mx-auto max-w-lg rounded-3xl border border-border bg-card-premium p-8 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-2">Restricted</p>
      <h2 className="mt-3 font-display text-xl font-semibold">Your role cannot open {title}</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Ask a founder to change your role if you need this area. Permissions are listed on the Roles &amp; permissions page.
      </p>
    </div>
  );
}

function AdminShell() {
  const [open, setOpen] = useState(false);
  const path = useRouterState({ select: (s) => s.location.pathname });
  const auth = useAuth();
  useEffect(() => { setOpen(false); }, [path]);
  const currentModule = MODULES.find((m) =>
    m.path === "/admin" ? path === "/admin" || path === "/admin/" : path === m.path || path.startsWith(`${m.path}/`),
  );
  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-border bg-sidebar/80 backdrop-blur-xl lg:block">
        <Sidebar />
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <Button variant="ghost" aria-label="Close menu" className="absolute inset-0 h-full w-full rounded-none bg-background/70 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] border-r border-border bg-sidebar">
            <Button variant="ghost" aria-label="Close menu" onClick={() => setOpen(false)} className="absolute right-3 top-4 grid h-8 w-8 place-items-center rounded-lg hover:bg-foreground/10">
              <X className="h-4 w-4" />
            </Button>
            <Sidebar onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-background/70 px-4 backdrop-blur-xl sm:px-6">
          <Button variant="ghost" aria-label="Open menu" onClick={() => setOpen(true)} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg hover:bg-foreground/10 lg:hidden">
            <Menu className="h-5 w-5" />
          </Button>
          <GlobalTools />
        </header>
        <BackendAlert />
        <main className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:px-8">
          {currentModule && !auth.can(currentModule.key) ? <NoModuleAccess title={currentModule.title} /> : <Outlet />}
        </main>
      </div>
      <Toaster position="bottom-right" />
    </div>
  );
}

function AdminLayout() {
  const auth = useAuth();

  if (import.meta.env.PROD && !auth.configured) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4">
        <section className="max-w-md rounded-3xl border border-border bg-card-premium p-8 text-center">
          <h1 className="text-xl font-semibold">Admin is not configured</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            Admin access is disabled because the production Supabase connection is missing. Configure the production environment and redeploy.
          </p>
        </section>
      </main>
    );
  }

  // Staff-only: no public sign-up, no unprovisioned or suspended accounts.
  if (auth.configured && auth.accessError) return <AccessDenied reason={auth.accessError} />;
  if (auth.configured && auth.loading) return <AdminAuthLoading />;
  if (auth.configured && !auth.session) return <AdminLogin />;

  const me = auth.account && auth.role
    ? {
        id: auth.account.user_id,
        name: auth.account.full_name || auth.account.email.split("@")[0] || "VYLO staff",
        email: auth.account.email,
        roleId: ROLE_IDS[auth.role],
        title: ROLE_LABELS[auth.role],
      }
    : undefined;

  return (
    <VlyoStoreProvider key={auth.session?.user.id ?? "demo"} me={me}>
      <ConfirmProvider>
        <AdminShell />
      </ConfirmProvider>
    </VlyoStoreProvider>
  );
}
