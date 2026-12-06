import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Bell, CheckCheck, ExternalLink, LogOut, RotateCcw, ScrollText, Search, Settings, ShieldCheck, Trash2, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { inputCls } from "./ui";
import { FormModal, useConfirm } from "./kit";
import { useActions, useDB } from "@/lib/vlyo/store";
import { searchAll, type SearchHit } from "@/lib/vlyo/search";
import { moduleByKey } from "@/lib/vlyo/modules";
import { ago } from "@/lib/vlyo/format";

export function GlobalTools() {
  return (
    <>
      <GlobalSearch />
      <div className="ml-auto flex shrink-0 items-center gap-2">
        <NotificationCentre />
        <ProfileMenu />
      </div>
    </>
  );
}

function GlobalSearch() {
  const db = useDB();
  const { setIntent } = useActions();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const ref = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const hits = useMemo(() => searchAll(db, q), [db, q]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); ref.current?.focus(); setOpen(true); }
      if (e.key === "/" && document.activeElement?.tagName !== "INPUT" && document.activeElement?.tagName !== "TEXTAREA") { e.preventDefault(); ref.current?.focus(); setOpen(true); }
    };
    const onClick = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onClick);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("mousedown", onClick); };
  }, []);
  useEffect(() => setActive(0), [q]);

  const go = (hit: SearchHit) => {
    if (hit.id) setIntent({ module: hit.module, id: hit.id, action: "open" });
    navigate({ to: hit.path });
    setQ(""); setOpen(false); ref.current?.blur();
  };

  const grouped = hits.reduce<Record<string, SearchHit[]>>((acc, h) => { (acc[h.kind] ??= []).push(h); return acc; }, {});
  let index = -1;
  return (
    <div ref={box} className="relative min-w-0 max-w-md flex-1">
      <label className="relative flex h-10 items-center">
        <Search className="pointer-events-none absolute left-3 h-4 w-4 text-muted-foreground" />
        <input ref={ref} aria-label="Global search" role="combobox" aria-expanded={open && Boolean(q)} aria-controls="global-search-results" value={q}
          onFocus={() => setOpen(true)}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(hits.length - 1, a + 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
            if (e.key === "Enter" && hits[active]) { e.preventDefault(); go(hits[active]!); }
            if (e.key === "Escape") { setOpen(false); ref.current?.blur(); }
          }}
          placeholder="Search users, orders, releases, servers…" className={`${inputCls} pl-9 pr-3 md:pr-16`} />
        <kbd className="absolute right-3 hidden rounded-md border border-border bg-surface-2 px-1.5 text-[10px] text-muted-foreground md:block">Ctrl K</kbd>
      </label>
      {open && q.trim() && (
        <div id="global-search-results" role="listbox" aria-label="Search results" className="absolute left-0 top-12 z-50 max-h-[70vh] w-full min-w-[18rem] overflow-y-auto rounded-xl border border-border bg-popover p-2 shadow-lg sm:min-w-[28rem]">
          {hits.length === 0 ? <p className="px-3 py-6 text-center text-sm text-muted-foreground">No results for “{q}”.</p> : Object.entries(grouped).map(([kind, list]) => (
            <div key={kind} className="mb-1">
              <p className="px-3 pb-1 pt-2 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground/70">{kind === "Page" ? "Modules" : kind}</p>
              {list.map((hit) => {
                index++;
                const i = index;
                const Icon = moduleByKey(hit.module)?.icon ?? Search;
                return (
                  <button key={hit.key} role="option" aria-selected={i === active} onMouseEnter={() => setActive(i)} onClick={() => go(hit)}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left ${i === active ? "bg-secondary" : ""}`}>
                    <Icon className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.7} />
                    <span className="min-w-0"><span className="block truncate text-sm">{hit.title}</span><span className="block truncate text-xs text-muted-foreground">{hit.sub}</span></span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function NotificationCentre() {
  const notifications = useDB((db) => db.notifications);
  const { markNotifications, clearNotifications } = useActions();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const unread = notifications.filter((n) => !n.read).length;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Notifications (${unread} unread)`} className="relative h-10 w-10 rounded-xl">
          <Bell />
          {unread > 0 && <span className="absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-brand-2 px-1 text-[9px] font-semibold text-primary-foreground ring-2 ring-background">{unread}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[22rem] max-w-[calc(100vw-2rem)] border-border bg-popover p-0">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div><p className="text-sm font-semibold">Notifications</p><p className="text-xs text-muted-foreground">{unread} unread</p></div>
          <div className="flex gap-1">
            <Button variant="ghost" size="icon" className="h-8 w-8" title="Mark all as read" aria-label="Mark all notifications read" disabled={!unread} onClick={() => markNotifications("all")}><CheckCheck /></Button>
            <Button variant="ghost" size="icon" className="h-8 w-8" title="Clear all" aria-label="Clear all notifications" disabled={!notifications.length} onClick={() => { clearNotifications(); toast.success("Notifications cleared"); }}><Trash2 /></Button>
          </div>
        </div>
        <div className="max-h-96 overflow-y-auto">
          {notifications.length === 0 ? <p className="px-4 py-10 text-center text-sm text-muted-foreground">You're all caught up.</p> : notifications.slice(0, 30).map((n) => {
            const mod = moduleByKey(n.module);
            const Icon = mod?.icon ?? Bell;
            return (
              <button key={n.id} className="flex w-full gap-3 border-b border-border px-4 py-3 text-left last:border-0 hover:bg-foreground/[0.04]"
                onClick={() => { markNotifications([n.id]); setOpen(false); if (mod) navigate({ to: mod.path }); }}>
                <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg icon-chip"><Icon className="h-4 w-4" strokeWidth={1.7} /></span>
                <span className="min-w-0 flex-1">
                  <span className={`block text-sm ${n.read ? "text-muted-foreground" : "font-medium"}`}>{n.title}</span>
                  <span className="block truncate text-xs text-muted-foreground">{n.body}</span>
                  <span className="mt-0.5 block text-[11px] text-muted-foreground/80">{mod?.title ?? "VLYO"} · {ago(n.at)}</span>
                </span>
                {!n.read && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-brand-2" />}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function ProfileMenu() {
  const me = useDB((db) => db.admins.find((a) => a.id === db.currentAdminId));
  const role = useDB((db) => db.roles.find((r) => r.id === me?.roleId));
  const { setCurrentAdmin, reset, log } = useActions();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const initial = useMemo(() => ({ name: me?.name ?? "", email: me?.email ?? "", title: me?.title ?? "" }), [me?.name, me?.email, me?.title]);
  if (!me) return null;
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" aria-label="Admin profile menu" className="h-10 gap-3 rounded-xl border border-border bg-surface/60 px-2">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand-gradient text-[11px] font-semibold text-primary-foreground">{me.name.split(" ").map((n) => n[0]).slice(0, 2).join("")}</span>
            <span className="hidden text-left leading-tight sm:block"><span className="block text-xs">{me.name}</span><span className="block text-[10px] text-muted-foreground">{role?.name ?? "Admin"}</span></span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60 border-border bg-popover">
          <DropdownMenuLabel className="font-normal"><p className="text-sm font-medium">{me.name}</p><p className="text-xs text-muted-foreground">{me.email}</p></DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setEditing(true)}><UserRound className="h-4 w-4" />Edit profile</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => navigate({ to: "/admin/settings" })}><Settings className="h-4 w-4" />Settings</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => navigate({ to: "/admin/roles" })}><ShieldCheck className="h-4 w-4" />Roles & permissions</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => navigate({ to: "/admin/audit" })}><ScrollText className="h-4 w-4" />My activity</DropdownMenuItem>
          <DropdownMenuItem asChild><Link to="/"><ExternalLink className="h-4 w-4" />View website</Link></DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => confirm({ title: "Reset sample data?", description: "Every change made in this preview session will be discarded and the original VLYO sample data restored.", confirmLabel: "Reset data", destructive: true, onConfirm: () => { reset(); toast.success("Sample data restored"); } })}>
            <RotateCcw className="h-4 w-4" />Reset sample data
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => { log({ action: "login", module: "admins", recordId: me.id, recordLabel: me.name, summary: "Signed out (preview)", before: "", after: "" }); toast.info("Sign-in isn't connected in this preview, so you stay signed in."); }}>
            <LogOut className="h-4 w-4" />Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <FormModal open={editing} onOpenChange={setEditing} title="Edit your profile" initial={initial}
        fields={[{ name: "name", label: "Full name", required: true }, { name: "email", label: "Email", type: "email", required: true }, { name: "title", label: "Job title", span: 2 }]}
        onSubmit={(v) => { setCurrentAdmin(v); setEditing(false); toast.success("Profile updated"); }} />
    </>
  );
}
