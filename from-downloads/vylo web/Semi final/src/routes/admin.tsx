import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ExternalLink, Menu, X } from "lucide-react";
import { BrandLogo } from "@/components/logo";
import { GlobalTools } from "@/components/admin/global-tools";
import { ConfirmProvider } from "@/components/admin/kit";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { VlyoStoreProvider, useDB } from "@/lib/vlyo/store";
import { MODULES, MODULE_GROUPS } from "@/lib/vlyo/modules";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin — VLYO" },
      { name: "description", content: "VLYO ecosystem management dashboard for users, products, servers, esports, store and website." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Admin — VLYO" },
      { property: "og:description", content: "VLYO ecosystem management dashboard." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminLayout,
});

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
  return (
    <div className="flex h-full flex-col">
      <Link to="/admin" onClick={onNavigate} className="flex h-16 shrink-0 items-center gap-2.5 px-5">
        <BrandLogo />
        <span className="font-display text-lg font-semibold tracking-[0.06em]">VLYO</span>
        <span className="rounded-md border border-border bg-surface-2 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Admin</span>
      </Link>
      <nav aria-label="Admin modules" className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
        {MODULE_GROUPS.map((group) => (
          <div key={group}>
            <p className="px-3 pb-2 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground/70">{group}</p>
            <ul className="space-y-0.5">
              {MODULES.filter((m) => m.group === group).map((m) => {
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
        ))}
      </nav>
      <div className="m-3 shrink-0 rounded-2xl border border-border bg-card-premium p-4">
        <p className="text-sm font-medium">Front end preview</p>
        <p className="mt-1 text-xs text-muted-foreground">Showing sample data. Changes last until you reload.</p>
        <Link to="/" className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-brand-2 hover:underline">
          View website <ExternalLink className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
}

function AdminShell() {
  const [open, setOpen] = useState(false);
  const path = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => { setOpen(false); }, [path]);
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
        <main className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
      <Toaster position="bottom-right" />
    </div>
  );
}

function AdminLayout() {
  return (
    <VlyoStoreProvider>
      <ConfirmProvider>
        <AdminShell />
      </ConfirmProvider>
    </VlyoStoreProvider>
  );
}
