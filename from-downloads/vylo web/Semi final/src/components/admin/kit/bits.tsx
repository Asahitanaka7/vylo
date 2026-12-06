import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { useDB } from "@/lib/vlyo/store";
import { ago, fmtDateTime } from "@/lib/vlyo/format";
import { Avatar } from "../ui";
import type { Edition } from "@/lib/vlyo/types";

/** Avatar + name + secondary line for a VLYO user id. */
export function UserCell({ userId, sub = "email" }: { userId: string; sub?: "email" | "id" | "username" | "none" }) {
  const user = useDB((db) => db.users.find((u) => u.id === userId));
  if (!user) return <span className="text-muted-foreground">{userId ? `${userId} (removed)` : "—"}</span>;
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <Avatar name={user.name} />
      <div className="min-w-0">
        <p className="truncate font-medium">{user.name}</p>
        {sub !== "none" && <p className="truncate text-xs text-muted-foreground">{sub === "email" ? user.email : sub === "username" ? `@${user.username}` : user.id}</p>}
      </div>
    </div>
  );
}

export function AdminCell({ adminId, fallback = "Unassigned" }: { adminId: string; fallback?: string }) {
  const admin = useDB((db) => db.admins.find((a) => a.id === adminId));
  if (adminId === "system") return <span className="text-muted-foreground">System</span>;
  if (!admin) return <span className="text-muted-foreground">{fallback}</span>;
  return <div className="flex min-w-0 items-center gap-2"><Avatar name={admin.name} /><span className="truncate">{admin.name}</span></div>;
}

export function useUserName() {
  const users = useDB((db) => db.users);
  return (id: string) => users.find((u) => u.id === id)?.name ?? id;
}
export function useAdminName() {
  const admins = useDB((db) => db.admins);
  return (id: string) => (id === "system" ? "System" : admins.find((a) => a.id === id)?.name ?? (id ? id : "Unassigned"));
}

const editionCls: Record<Edition, string> = {
  Lite: "border-border bg-muted text-muted-foreground",
  Studio: "border-brand-4/30 bg-brand-4/15 text-brand-4",
  Private: "border-brand-3/35 bg-brand-3/20 text-foreground",
  "Private+": "border-brand-2/40 bg-brand-2/15 text-brand-2",
};
export function EditionBadge({ edition }: { edition: Edition }) {
  return <span className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${editionCls[edition]}`}>{edition}</span>;
}

/** Definition list used inside detail sheets. */
export function KeyValues({ items, cols = 2 }: { items: { label: string; value: ReactNode }[]; cols?: 1 | 2 | 3 }) {
  return (
    <dl className={`grid grid-cols-1 gap-x-6 gap-y-4 ${cols === 2 ? "sm:grid-cols-2" : cols === 3 ? "sm:grid-cols-3" : ""}`}>
      {items.map((it) => (
        <div key={it.label} className="min-w-0 border-b border-border pb-3">
          <dt className="text-xs text-muted-foreground">{it.label}</dt>
          <dd className="mt-1 break-words text-sm">{it.value === "" || it.value === undefined || it.value === null ? "—" : it.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Timeline({ items, empty = "No activity yet." }: { items: { id: string; title: ReactNode; at: string; body?: ReactNode; tone?: "brand" | "muted" | "danger" | "success" }[]; empty?: string }) {
  if (!items.length) return <p className="py-6 text-center text-sm text-muted-foreground">{empty}</p>;
  const dot = { brand: "bg-brand-2", muted: "bg-muted-foreground/50", danger: "bg-destructive", success: "bg-chart-2" } as const;
  return (
    <ol className="relative space-y-4 border-l border-border pl-5">
      {items.map((it) => (
        <li key={it.id} className="relative">
          <span className={`absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-popover ${dot[it.tone ?? "brand"]}`} />
          <p className="text-sm">{it.title}</p>
          {it.body && <div className="mt-1 text-sm text-muted-foreground">{it.body}</div>}
          <p className="mt-0.5 text-xs text-muted-foreground" title={fmtDateTime(it.at)}>{fmtDateTime(it.at)} · {ago(it.at)}</p>
        </li>
      ))}
    </ol>
  );
}

/** Compact inline metric used in page summary strips. */
export function MiniStat({ label, value, icon: Icon, tone = "default" }: { label: string; value: ReactNode; icon?: LucideIcon; tone?: "default" | "good" | "warn" | "bad" }) {
  const toneCls = { default: "", good: "text-chart-2", warn: "text-chart-3", bad: "text-destructive" }[tone];
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-border bg-card-premium px-4 py-3.5">
      {Icon && <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[11px] icon-chip"><Icon className="h-4 w-4" strokeWidth={1.7} /></span>}
      <div className="min-w-0">
        <p className="truncate text-xs text-muted-foreground">{label}</p>
        <p className={`truncate text-lg font-semibold tracking-tight ${toneCls}`}>{value}</p>
      </div>
    </div>
  );
}

export function StatStrip({ children }: { children: ReactNode }) {
  return <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">{children}</div>;
}

/** Usage meter with label. */
export function Meter({ value, max = 100, label, warnAt = 75, dangerAt = 90 }: { value: number; max?: number; label?: string; warnAt?: number; dangerAt?: number }) {
  const p = max ? Math.min(100, (value / max) * 100) : 0;
  const color = p >= dangerAt ? "bg-destructive" : p >= warnAt ? "bg-chart-3" : "bg-brand-gradient";
  return (
    <div className="min-w-24">
      {label && <div className="mb-1 flex justify-between text-[11px] text-muted-foreground"><span>{label}</span><span className="tabular-nums">{Math.round(p)}%</span></div>}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full ${color}`} style={{ width: `${p}%` }} /></div>
    </div>
  );
}

/** Coloured preview tile for cosmetics, products and articles without an uploaded image. */
export function HueTile({ hue, image, label, className = "h-12 w-12" }: { hue: number; image?: string; label: string; className?: string }) {
  if (image) return <img src={image} alt={label} className={`${className} shrink-0 rounded-xl border border-border object-cover`} />;
  return (
    <span aria-hidden className={`${className} grid shrink-0 place-items-center rounded-xl border border-border text-xs font-semibold text-primary-foreground`}
      style={{ background: `linear-gradient(135deg, oklch(0.72 0.19 ${hue}), oklch(0.5 0.2 ${(hue + 60) % 360}))` }}>
      {label.split(" ").map((p) => p[0]).slice(0, 2).join("")}
    </span>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return <div className="mb-3 flex items-center justify-between gap-3"><h3 className="text-sm font-semibold">{children}</h3>{action}</div>;
}
