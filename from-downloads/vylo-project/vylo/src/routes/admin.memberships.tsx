import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { PageHeader, Panel, StatusBadge, btnSoft } from "@/components/admin/ui";
import {
  BarsChart,
  DataTable,
  DetailSheet,
  EditionBadge,
  FormModal,
  KeyValues,
  MiniStat,
  StatStrip,
  Timeline,
  UserCell,
  opts,
  useConfirm,
  useRecordIntent,
  type Column,
  type FieldDef,
} from "@/components/admin/kit";
import { useActions, useDB } from "@/lib/vlyo/store";
import { EDITIONS, type Edition, type MembershipPlan, type Subscription, type SubscriptionEvent } from "@/lib/vlyo/types";
import { inr, fmtDate } from "@/lib/vlyo/format";
import { NOW } from "@/lib/vlyo/seed";
import { within } from "@/lib/vlyo/selectors";
import { adminHead } from "@/lib/admin-meta";
export const Route = createFileRoute("/admin/memberships")({
  head: () => adminHead("Memberships", "Manage VYLO edition benefits, subscription renewals and membership history."),
  component: Page,
});
const fields: FieldDef<MembershipPlan>[] = [
  { name: "tagline", label: "Tagline", required: true },
  {
    name: "price",
    label: "Monthly price (₹)",
    type: "number",
    min: 0,
    required: true,
    hint: "Lite and Studio remain free.",
    validate: (v, p) => ((p.edition === "Lite" || p.edition === "Studio") && v !== 0 ? "Lite and Studio must remain ₹0" : null),
  },
  { name: "benefits", label: "Benefits", type: "tags", required: true },
  { name: "highlight", label: "Highlight", type: "switch" },
  { name: "active", label: "Active", type: "switch" },
];
function Page() {
  const db = useDB();
  const a = useActions();
  const confirm = useConfirm();
  const [edit, setEdit] = useState<MembershipPlan | null>(null);
  const [viewId, setViewId] = useState<string | null>(null);
  const [change, setChange] = useState<Subscription | null>(null);
  const view = db.subscriptions.find((s) => s.id === viewId);
  useRecordIntent("memberships", {
    onOpen: (id) => {
      const p = db.plans.find((x) => x.id === id);
      if (p) setEdit(p);
      else setViewId(id);
    },
    onCreate: () => setEdit(db.plans[0] ?? null),
  });
  const paid = db.subscriptions.filter((s) => s.price > 0);
  const active = paid.filter((s) => s.status === "active");
  const cancellations = paid.filter((s) => s.history.some((h) => h.event === "cancellation" && within(h.at, 30))).length;
  const events = db.subscriptions
    .flatMap((s) => s.history.map((h, i) => ({ ...h, id: `${s.id}-${i}`, userId: s.userId })))
    .filter((h) => ["renewal", "upgrade", "downgrade", "cancellation"].includes(h.event))
    .sort((x, y) => y.at.localeCompare(x.at));
  const operate = (s: Subscription, label: string, run: () => void) =>
    confirm({
      title: `${label} subscription?`,
      description: "This updates the shared preview subscription and records its history. No payment is processed.",
      onConfirm: () => {
        run();
        toast.success(`Subscription ${label.toLowerCase()}`);
      },
    });
  const update = (s: Subscription, patch: Partial<Subscription>, event?: SubscriptionEvent) =>
    a.update("subscriptions", s.id, (x) => ({
      ...patch,
      ...(event ? { history: [...x.history, { event, edition: patch.edition ?? x.edition, at: new Date().toISOString() }] } : {}),
    }));
  const cols: Column<Subscription>[] = [
    { id: "user", header: "VYLO user", cell: (s) => <UserCell userId={s.userId} /> },
    { id: "edition", header: "Edition", cell: (s) => <EditionBadge edition={s.edition} />, csv: (s) => s.edition },
    { id: "price", header: "Price", cell: (s) => (s.price ? `${inr(s.price)}/month` : "Free"), sort: (s) => s.price },
    { id: "status", header: "Status", cell: (s) => <StatusBadge value={s.status} />, csv: (s) => s.status },
    { id: "started", header: "Started", cell: (s) => fmtDate(s.startedAt), sort: (s) => s.startedAt },
    { id: "renews", header: "Renews / ended", cell: (s) => fmtDate(s.renewsAt), sort: (s) => s.renewsAt },
    {
      id: "auto",
      header: "Auto renew",
      cell: (s) => (
        <Switch
          aria-label={`Auto renew ${s.id}`}
          disabled={s.price === 0 || s.status === "cancelled" || s.status === "expired"}
          checked={s.autoRenew}
          onCheckedChange={(v) => operate(s, "Update auto renewal", () => update(s, { autoRenew: v }))}
        />
      ),
      csv: (s) => s.autoRenew,
    },
  ];
  const editionValues = { edition: change?.edition ?? ("Private" as Edition) };
  const union = [...new Set(db.plans.flatMap((p) => p.benefits))];
  return (
    <div className="space-y-6">
      <PageHeader
        title="Memberships"
        sub="Free tools for every player. Premium identity for enthusiasts and the elite."
        actions={
          <button className={btnSoft} onClick={() => setEdit(db.plans[0] ?? null)}>
            Edit plans
          </button>
        }
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {db.plans.map((p) => (
          <Panel key={p.id} title={p.edition}>
            <div className="space-y-4 p-5">
              <EditionBadge edition={p.edition} />
              <p className="text-2xl font-semibold">{p.price ? `${inr(p.price)}/month` : "Free"}</p>
              <p className="text-sm text-muted-foreground">{p.tagline}</p>
              <ul className="space-y-2 text-sm">
                {p.benefits.map((b) => (
                  <li key={b}>✓ {b}</li>
                ))}
              </ul>
              <p className="text-xs text-muted-foreground">
                {db.subscriptions.filter((s) => s.edition === p.edition && s.status === "active").length} active subscribers ·{" "}
                {p.active ? "Available" : "Inactive"}
              </p>
              <button className={btnSoft} onClick={() => setEdit(p)}>
                Edit plan
              </button>
            </div>
          </Panel>
        ))}
      </div>
      <Panel title="Membership comparison">
        <div className="relative overflow-x-auto p-5">
          <table className="w-full text-left text-sm">
            <thead>
              <tr>
                <th className="p-3">Benefit</th>
                {db.plans.map((p) => (
                  <th key={p.id} className="p-3">
                    {p.edition}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {union.map((b) => (
                <tr key={b} className="border-t border-border">
                  <td className="p-3">{b}</td>
                  {db.plans.map((p) => (
                    <td key={p.id} className="p-3">
                      {db.plans.some((q) => EDITIONS.indexOf(q.edition) <= EDITIONS.indexOf(p.edition) && q.benefits.includes(b))
                        ? "✓"
                        : "—"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      <StatStrip>
        <MiniStat label="Active paid subscriptions" value={active.length} />
        <MiniStat label="MRR" value={inr(active.reduce((n, s) => n + s.price, 0))} />
        <MiniStat
          label="Renewals due · 7 days"
          value={
            active.filter((s) => {
              const d = new Date(s.renewsAt).getTime() - NOW;
              return d >= 0 && d <= 7 * 86400000;
            }).length
          }
        />
        <MiniStat label="Cancellations · 30 days" value={cancellations} />
        <MiniStat label="Churn · 30 days" value={`${((cancellations / Math.max(1, active.length + cancellations)) * 100).toFixed(1)}%`} />
      </StatStrip>
      <DataTable
        title="Subscriptions"
        rows={db.subscriptions}
        columns={cols}
        search={(s) => `${s.id} ${db.users.find((u) => u.id === s.userId)?.name ?? s.userId}`}
        exportName="vylo-subscriptions"
        onRowClick={(s) => setViewId(s.id)}
        tabs={[
          { value: "active", label: "Active", filter: (s) => s.price > 0 && s.status === "active" },
          { value: "trial", label: "Trial / Past due", filter: (s) => s.price > 0 && ["trial", "past_due"].includes(s.status) },
          { value: "expired", label: "Expired", filter: (s) => s.price > 0 && s.status === "expired" },
          { value: "cancelled", label: "Cancelled", filter: (s) => s.price > 0 && s.status === "cancelled" },
          { value: "all", label: "All incl. free", filter: () => true },
        ]}
        filters={[{ id: "edition", label: "Edition", options: opts(EDITIONS), get: (s) => s.edition }]}
        rowActions={[
          { label: "View", onSelect: (s) => setViewId(s.id) },
          {
            label: "Renew (+30 days)",
            hidden: (s) => !s.price,
            onSelect: (s) =>
              operate(s, "Renew", () =>
                update(
                  s,
                  {
                    status: "active",
                    renewsAt: new Date(Math.max(Date.now(), new Date(s.renewsAt).getTime() || 0) + 30 * 86400000).toISOString(),
                  },
                  "renewal",
                ),
              ),
          },
          { label: "Upgrade / Downgrade", onSelect: setChange },
          {
            label: "Cancel",
            hidden: (s) => s.status === "cancelled",
            onSelect: (s) => operate(s, "Cancel", () => update(s, { status: "cancelled", autoRenew: false }, "cancellation")),
          },
          {
            label: "Reactivate",
            hidden: (s) => s.status === "active",
            onSelect: (s) =>
              operate(s, "Reactivate", () =>
                update(
                  s,
                  { status: "active", autoRenew: s.price > 0, renewsAt: s.price ? new Date(Date.now() + 30 * 86400000).toISOString() : "" },
                  "renewal",
                ),
              ),
          },
          {
            label: "Delete",
            destructive: true,
            onSelect: (s) =>
              confirm({
                title: "Delete subscription?",
                description: "History will be removed. The user edition is not changed.",
                destructive: true,
                onConfirm: () => {
                  a.remove("subscriptions", s.id);
                  toast.success("Subscription deleted");
                },
              }),
          },
        ]}
      />
      <Panel title="Subscription events">
        <div className="grid grid-cols-1 gap-5 p-5 xl:grid-cols-2">
          <BarsChart
            data={["renewal", "upgrade", "downgrade", "cancellation"].map((event) => ({
              event,
              count: events.filter((h) => h.event === event).length,
            }))}
            x="event"
            series={[{ key: "count", label: "Events" }]}
          />
          <Timeline
            items={events.slice(0, 10).map((h) => ({
              id: h.id,
              title: (
                <span>
                  {db.users.find((u) => u.id === h.userId)?.name ?? h.userId} · {h.event} · {h.edition}
                </span>
              ),
              at: h.at,
            }))}
          />
        </div>
      </Panel>
      {edit && (
        <FormModal
          open
          onOpenChange={(o) => {
            if (!o) setEdit(null);
          }}
          title={`Edit ${edit.edition} plan`}
          initial={edit}
          fields={fields}
          onSubmit={(v) => {
            a.update("plans", edit.id, v);
            setEdit(null);
            toast.success("Plan updated; existing subscriptions retain their price");
          }}
        />
      )}
      {change && (
        <FormModal
          open
          onOpenChange={(o) => {
            if (!o) setChange(null);
          }}
          title="Change membership"
          initial={editionValues}
          fields={[{ name: "edition", label: "Edition", type: "select", required: true, options: opts(EDITIONS) }]}
          onSubmit={(v) => {
            if (v.edition === change.edition) return "Choose a different edition";
            const p = db.plans.find((p) => p.edition === v.edition);
            if (!p?.active) return "This plan is unavailable";
            operate(change, "Change membership", () => {
              update(
                change,
                {
                  edition: v.edition,
                  price: p.price,
                  status: "active",
                  autoRenew: p.price > 0,
                  renewsAt: p.price ? new Date(Date.now() + 30 * 86400000).toISOString() : "",
                },
                EDITIONS.indexOf(v.edition) > EDITIONS.indexOf(change.edition) ? "upgrade" : "downgrade",
              );
              a.update("users", change.userId, { edition: v.edition });
              setChange(null);
            });
           return undefined; }}
        />
      )}
      <DetailSheet
        open={!!view}
        onOpenChange={(o) => {
          if (!o) setViewId(null);
        }}
        title="Subscription history"
        tabs={
          view
            ? [
                {
                  value: "overview",
                  label: "Overview",
                  content: (
                    <KeyValues
                      items={[
                        { label: "User", value: <UserCell userId={view.userId} /> },
                        { label: "Edition", value: <EditionBadge edition={view.edition} /> },
                        { label: "Price", value: inr(view.price) },
                        { label: "Status", value: <StatusBadge value={view.status} /> },
                      ]}
                    />
                  ),
                },
                {
                  value: "history",
                  label: "History",
                  content: (
                    <Timeline
                      items={[...view.history].reverse().map((h, i) => ({ id: String(i), title: `${h.event} · ${h.edition}`, at: h.at }))}
                    />
                  ),
                },
              ]
            : []
        }
      />
    </div>
  );
}
