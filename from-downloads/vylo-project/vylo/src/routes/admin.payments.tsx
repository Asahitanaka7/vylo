import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { CreditCard, CircleAlert, Clock, RotateCcw, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Panel, StatCard, StatusBadge } from "@/components/admin/ui";
import {
  DataTable,
  DetailSheet,
  KeyValues,
  Timeline,
  UserCell,
  TrendChart,
  DonutChart,
  BarsChart,
  opts,
  useConfirm,
  useRecordIntent,
  type Column,
} from "@/components/admin/kit";
import { useActions, useDB } from "@/lib/vlyo/store";
import type { Payment, PaymentMethod } from "@/lib/vlyo/types";
import { fmtDate, inr } from "@/lib/vlyo/format";
import { within } from "@/lib/vlyo/selectors";
import { adminHead } from "@/lib/admin-meta";
export const Route = createFileRoute("/admin/payments")({
  head: () => adminHead("Payments", "Review VYLO payment volume, providers, failures and reconciliation."),
  component: Page,
});
const providers = ["Razorpay", "Stripe", "PayPal", "PhonePe"];
const methods: PaymentMethod[] = ["UPI", "Card", "Net banking", "Wallet", "PayPal"];
function Page() {
  const db = useDB();
  const actions = useActions();
  const confirm = useConfirm();
  const [viewId, setViewId] = useState<string | null>(null);
  const view = db.payments.find((p) => p.id === viewId);
  const order = view && db.orders.find((o) => o.id === view.orderId);
  useRecordIntent("payments", {
    onOpen: setViewId,
    onCreate: () => {
      actions.notify("Manual payments", "Create a manual order in Orders to record a linked payment.", "orders");
      toast.info("Create a manual order in Orders to record a payment");
    },
  });
  const successful = db.payments.filter((p) => p.status === "success");
  const failed = db.payments.filter((p) => p.status === "failed");
  const volume = (rows: Payment[]) => rows.reduce((s, p) => s + p.amount, 0);
  const log = (p: Payment, summary: string) =>
    actions.log({ action: "update", module: "payments", recordId: p.id, recordLabel: p.reference, summary, before: "", after: "" });
  const refund = (p: Payment) =>
    confirm({
      title: `Refund ${inr(p.amount)}?`,
      destructive: true,
      description: "Updates this payment and its order in the preview ledger only.",
      input: { label: "Refund reason", required: true },
      onConfirm: (reason) => {
        const current = actions.getState().payments.find((x) => x.id === p.id);
        if (current?.status !== "success") {
          toast.error("Only successful payments can be refunded");
          return;
        }
        actions.update("payments", p.id, { status: "refunded" }, { summary: `Refund: ${reason}` });
        const linked = actions.getState().orders.find((o) => o.id === p.orderId);
        if (linked)
          actions.update("orders", linked.id, (o) => ({
            status: "refunded",
            history: [...o.history, { status: "refunded", at: new Date().toISOString(), note: reason }],
          }));
        toast.success("Payment and linked order refunded");
      },
    });
  const retry = (p: Payment) =>
    confirm({
      title: "Retry failed payment?",
      description: "Simulates a retry. No payment provider is contacted.",
      onConfirm: () => {
        const current = actions.getState().payments.find((x) => x.id === p.id);
        const linked = actions.getState().orders.find((o) => o.id === p.orderId);
        if (current?.status !== "failed" || (linked && ["cancelled", "refunded", "paid"].includes(linked.status))) {
          toast.error("This payment cannot be retried in its current order state");
          return;
        }
        actions.update("payments", p.id, { status: "pending", failureReason: "" }, { summary: "Simulated retry started" });
        toast.info("Retry is pending confirmation");
        confirm({
          title: "Confirm simulated payment success?",
          description: "Confirming marks the pending attempt successful and its linked order paid. Cancel leaves it pending.",
          onConfirm: () => {
            const latest = actions.getState();
            const pending = latest.payments.find((x) => x.id === p.id);
            const latestOrder = latest.orders.find((o) => o.id === p.orderId);
            if (pending?.status !== "pending" || (latestOrder && ["refunded", "cancelled", "paid"].includes(latestOrder.status))) {
              toast.error("Payment or order changed; retry was not completed");
              return;
            }
            actions.update("payments", p.id, { status: "success", failureReason: "" }, { summary: "Simulated retry succeeded" });
            if (latestOrder)
              actions.update("orders", latestOrder.id, (o) => ({
                status: "paid",
                history: [...o.history, { status: "paid", at: new Date().toISOString(), note: `Retry succeeded: ${p.id}` }],
              }));
            toast.success("Retry succeeded; linked order marked paid");
          },
        });
      },
    });
  const columns: Column<Payment>[] = [
    { id: "id", header: "Payment ID", cell: (p) => <span className="font-mono text-xs">{p.id}</span>, sort: (p) => p.id },
    {
      id: "reference",
      header: "Reference",
      cell: (p) => <span className="font-mono text-xs">{p.reference}</span>,
      sort: (p) => p.reference,
    },
    { id: "order", header: "Order ID", cell: (p) => <span className="font-mono text-xs">{p.orderId}</span>, sort: (p) => p.orderId },
    {
      id: "customer",
      header: "Customer",
      cell: (p) => <UserCell userId={p.userId} />,
      csv: (p) => db.users.find((u) => u.id === p.userId)?.email ?? p.userId,
    },
    { id: "amount", header: "Amount", cell: (p) => inr(p.amount), sort: (p) => p.amount },
    { id: "provider", header: "Provider", cell: (p) => p.provider, sort: (p) => p.provider },
    { id: "method", header: "Method", cell: (p) => p.method, sort: (p) => p.method },
    { id: "status", header: "Status", cell: (p) => <StatusBadge value={p.status} />, sort: (p) => p.status },
    { id: "date", header: "Date", cell: (p) => fmtDate(p.createdAt), sort: (p) => p.createdAt },
  ];
  return (
    <>
      <PageHeader title="Payments" sub="Provider performance and the VYLO preview payment ledger. No real funds are moved." />
      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Successful volume" value={inr(volume(successful))} icon={CreditCard} />
        <StatCard label={`Failed · ${failed.length} attempts`} value={inr(volume(failed))} icon={CircleAlert} />
        <StatCard label="Pending" value={String(db.payments.filter((p) => p.status === "pending").length)} icon={Clock} />
        <StatCard label="Refunds" value={inr(volume(db.payments.filter((p) => p.status === "refunded")))} icon={RotateCcw} />
        <StatCard
          label="Success rate"
          value={`${db.payments.length ? ((successful.length / db.payments.length) * 100).toFixed(1) : "0"}%`}
          icon={CheckCircle}
        />
      </div>
      <div className="mb-6 grid min-w-0 gap-5 xl:grid-cols-3">
        <Panel title="Revenue · 90 days">
          <div className="p-4">
            <TrendChart
              data={db.dailyMetrics.filter((d) => within(d.date, 90))}
              x="date"
              series={[{ key: "revenue", label: "Revenue" }]}
              format={inr}
            />
          </div>
        </Panel>
        <Panel title="Successful volume by provider">
          <div className="p-4">
            <DonutChart
              data={providers.map((name) => ({ name, value: volume(successful.filter((p) => p.provider === name)) }))}
              format={inr}
            />
          </div>
        </Panel>
        <Panel title="Successful volume by method">
          <div className="p-4">
            <BarsChart
              data={methods.map((name) => ({ name, amount: volume(successful.filter((p) => p.method === name)) }))}
              x="name"
              series={[{ key: "amount", label: "Volume" }]}
              format={inr}
            />
          </div>
        </Panel>
      </div>
      <DataTable
        rows={db.payments}
        columns={columns}
        exportName="vylo-payments"
        search={(p) =>
          `${p.id} ${p.reference} ${p.orderId} ${db.users.find((u) => u.id === p.userId)?.name} ${db.users.find((u) => u.id === p.userId)?.email}`
        }
        date={(p) => p.createdAt}
        initialSort={{ id: "date", desc: true }}
        tabs={[
          ...(["success", "failed", "pending", "refunded"] as const).map((status) => ({
            value: status,
            label: status === "success" ? "Successful" : status[0]!.toUpperCase() + status.slice(1),
            filter: (p: Payment) => p.status === status,
          })),
          { value: "all", label: "All", filter: () => true },
        ]}
        filters={[
          { id: "provider", label: "Provider", options: opts(providers), get: (p) => p.provider },
          { id: "method", label: "Method", options: opts(methods), get: (p) => p.method },
        ]}
        onRowClick={(p) => setViewId(p.id)}
        rowActions={[
          { label: "View", onSelect: (p) => setViewId(p.id) },
          { label: "Refund", hidden: (p) => p.status !== "success", onSelect: refund },
          { label: "Retry", hidden: (p) => p.status !== "failed", onSelect: retry },
          {
            label: "Mark reconciled",
            onSelect: (p) =>
              confirm({
                title: "Mark payment reconciled?",
                description: "Adds a reconciliation entry to the audit log.",
                onConfirm: () => {
                  log(p, "Payment marked reconciled");
                  toast.success("Reconciliation logged");
                },
              }),
          },
          {
            label: "Copy reference",
            onSelect: (p) => {
              void navigator.clipboard
                .writeText(p.reference)
                .then(() => {
                  log(p, "Copied payment reference");
                  toast.success("Reference copied");
                })
                .catch(() => toast.error("Clipboard unavailable"));
            },
          },
        ]}
        empty={{ title: "No payments found", description: "Try a different payment status or date range." }}
      />
      <DetailSheet
        open={!!view}
        onOpenChange={(open) => {
          if (!open) setViewId(null);
        }}
        title={view?.id ?? "Payment"}
        tabs={
          view
            ? [
                {
                  value: "details",
                  label: "Details",
                  content: (
                    <div className="space-y-5">
                      <KeyValues
                        items={Object.entries(view)
                          .filter(([key]) => key !== "failureReason")
                          .map(([label, value]) => ({ label, value: String(value) }))}
                      />
                      <div className="rounded-xl border border-border p-4">
                        <h3 className="font-medium">Failure reason</h3>
                        <p className="mt-2 text-sm text-muted-foreground">{view.failureReason || "No failure reported"}</p>
                      </div>
                    </div>
                  ),
                },
                {
                  value: "order",
                  label: "Linked order",
                  content: order ? (
                    <div className="space-y-4">
                      <KeyValues
                        items={[
                          { label: "Order", value: order.id },
                          { label: "Status", value: order.status },
                          { label: "Total", value: inr(order.amount) },
                        ]}
                      />
                      <DataTable
                        rows={order.items.map((i, n) => ({ ...i, id: `${n}` }))}
                        columns={[
                          { id: "name", header: "Item", cell: (i) => i.name },
                          { id: "qty", header: "Quantity", cell: (i) => i.qty },
                          { id: "amount", header: "Total", cell: (i) => inr(i.price * i.qty) },
                        ]}
                      />
                    </div>
                  ) : (
                    <p>The linked order was removed.</p>
                  ),
                },
                {
                  value: "timeline",
                  label: "Timeline",
                  content: (
                    <Timeline
                      items={[
                        { id: "created", title: "Payment recorded", at: view.createdAt, body: view.reference },
                        ...db.auditLogs.filter((a) => a.recordId === view.id).map((a) => ({ id: a.id, title: a.summary, at: a.at })),
                        ...(order?.history ?? []).map((h, i) => ({ id: `order-${i}`, title: `Order ${h.status}`, at: h.at, body: h.note })),
                      ].sort((a, b) => b.at.localeCompare(a.at))}
                    />
                  ),
                },
              ]
            : []
        }
      />
    </>
  );
}
