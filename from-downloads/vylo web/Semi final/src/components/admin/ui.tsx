import type { LucideIcon } from "lucide-react";
import { ArrowDownRight, ArrowUpRight, Search } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

/** Page title row used at the top of every admin page. */
export function PageHeader({ title, sub, actions }: { title: string; sub?: string; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-3xl font-semibold">{title}</h1>
        {sub && <p className="mt-1.5 text-sm text-muted-foreground">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, sub, action, children, className = "" }: { title?: string; sub?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-border bg-card-premium ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-4">
          <div>
            {title && <h2 className="text-base font-semibold">{title}</h2>}
            {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function StatCard({ label, value, delta, icon: Icon, hint }: { label: string; value: string; delta?: number; icon: LucideIcon; hint?: string }) {
  const up = (delta ?? 0) >= 0;
  return (
    <div className="min-w-0 rounded-2xl border border-border bg-card-premium p-5">
      <div className="flex items-center justify-between gap-3">
        <span className="truncate text-sm text-muted-foreground">{label}</span>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[11px] icon-chip"><Icon className="h-4 w-4" strokeWidth={1.7} /></span>
      </div>
      <p className="mt-4 truncate text-3xl font-semibold tracking-tight">{value}</p>
      {delta !== undefined && (
        <p className={`mt-2 inline-flex items-center gap-1 text-xs font-medium ${up ? "text-chart-2" : "text-destructive"}`}>
          {up ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
          {Math.abs(delta)}% <span className="font-normal text-muted-foreground">{hint ?? "vs last period"}</span>
        </p>
      )}
      {delta === undefined && hint && <p className="mt-2 truncate text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

const tones = {
  green: "bg-chart-2/15 text-chart-2 border-chart-2/25",
  amber: "bg-chart-3/15 text-chart-3 border-chart-3/25",
  red: "bg-destructive/15 text-destructive border-destructive/25",
  blue: "bg-brand-4/15 text-brand-4 border-brand-4/25",
  pink: "bg-brand-2/15 text-brand-2 border-brand-2/25",
  violet: "bg-brand-3/20 text-foreground border-brand-3/30",
  muted: "bg-muted text-muted-foreground border-border",
} as const;
export type Tone = keyof typeof tones;

const toneFor: Record<string, Tone> = {
  active: "green", online: "green", paid: "green", published: "green", resolved: "green", stable: "green", live: "pink", completed: "muted",
  pending: "amber", maintenance: "amber", scheduled: "blue", beta: "blue", in_progress: "blue", upcoming: "blue", medium: "amber",
  banned: "red", offline: "red", failed: "red", refunded: "muted", draft: "muted", nightly: "violet", open: "pink",
  low: "muted", high: "red", urgent: "red", critical: "red",
  admin: "pink", moderator: "violet", creator: "blue", player: "muted", partner: "pink",
  // extended ecosystem statuses
  success: "green", available: "green", operational: "green", approved: "green", accepted: "green", enabled: "green", matched: "green", upheld: "green",
  degraded: "amber", in_review: "amber", past_due: "amber", trial: "blue", registration: "blue", coming_soon: "violet", in_development: "blue", planned: "muted",
  suspended: "amber", flagged: "amber", inactive: "muted", revoked: "red", lifted: "muted", expired: "muted", archived: "muted", hidden: "muted", retired: "muted",
  rejected: "red", cancelled: "muted", outage: "red", dismissed: "muted", removed: "red", restricted: "amber", sold_out: "amber", limited: "violet",
  warning: "amber", info: "blue", acknowledged: "blue", temporary: "amber", permanent: "red", report: "pink", mute: "violet",
  disabled: "muted", closed: "muted", invited: "blue", unlisted: "muted", public: "green", private: "violet", invite_only: "blue", members: "violet",
  common: "muted", rare: "blue", epic: "violet", legendary: "amber", elite: "pink",
};

export function StatusBadge({ value, tone, label }: { value: string; tone?: Tone; label?: string }) {
  const t = tone ?? toneFor[value] ?? "muted";
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${tones[t]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label ?? value.replace(/_/g, " ")}
    </span>
  );
}

export function SearchInput({ value, onChange, placeholder = "Search…" }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <label className="relative flex h-10 w-full items-center sm:w-72">
      <Search className="pointer-events-none absolute left-3 h-4 w-4 text-muted-foreground" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-10 w-full rounded-xl border border-input bg-surface/70 pl-9 pr-3 text-sm outline-none placeholder:text-muted-foreground focus:border-brand-2/50 focus:ring-2 focus:ring-ring/25"
      />
    </label>
  );
}

/** Pill-style segmented filter. */
export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="inline-flex min-h-10 max-w-full flex-wrap items-center gap-1 rounded-xl border border-border bg-surface/70 p-1">
      {options.map((o) => (
        <Button variant="ghost"
          key={o.value}
          onClick={() => onChange(o.value)}
          className={`h-8 rounded-lg px-3 text-xs font-medium transition-colors ${value === o.value ? "bg-secondary text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
        >
          {o.label}
        </Button>
      ))}
    </div>
  );
}

export const btnPrimary = "inline-flex h-10 items-center justify-center gap-2 rounded-xl btn-brand px-4 text-sm font-medium active:scale-[.98]";
export const btnSoft = "inline-flex h-10 items-center justify-center gap-2 rounded-xl btn-soft px-4 text-sm font-medium";
export const iconBtn = "grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground";

export function Avatar({ name }: { name: string }) {
  const initials = name.split(" ").map((p) => p[0]).slice(0, 2).join("");
  return <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-gradient text-[11px] font-semibold text-primary-foreground">{initials}</span>;
}

export function Empty({ text }: { text: string }) {
  return <div className="px-5 py-16 text-center text-sm text-muted-foreground">{text}</div>;
}

export const th = "h-11 px-4 text-left align-middle text-xs font-medium uppercase tracking-wider text-muted-foreground";
export const td = "px-4 py-3 align-middle";
export const tr = "border-b border-border transition-colors last:border-0 hover:bg-foreground/[0.03]";

export const inputCls = "h-10 w-full rounded-xl border border-input bg-surface/70 px-3 text-sm outline-none placeholder:text-muted-foreground focus:border-brand-2/50 focus:ring-2 focus:ring-ring/25";
export const textareaCls = "min-h-24 w-full rounded-xl border border-input bg-surface/70 px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus:border-brand-2/50 focus:ring-2 focus:ring-ring/25";

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-muted-foreground/80">{hint}</span>}
    </label>
  );
}

export function Select<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: readonly T[] | T[] }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value as T)} className={`${inputCls} capitalize`}>
      {options.map((o) => <option key={o} value={o} className="bg-popover">{o.replace("_", " ")}</option>)}
    </select>
  );
}

export function TableWrap({ children }: { children: ReactNode }) {
  return <div className="relative overflow-x-auto"><table className="w-full text-sm">{children}</table></div>;
}

export function Bar({ value, max = 100 }: { value: number; max?: number }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
      <div className="h-full rounded-full bg-brand-gradient" style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
    </div>
  );
}
