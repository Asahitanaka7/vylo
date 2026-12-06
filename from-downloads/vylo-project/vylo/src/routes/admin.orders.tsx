import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader, StatusBadge, btnPrimary } from "@/components/admin/ui";
import {
  DataTable,
  DetailSheet,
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
import { useActions, useDB, newId } from "@/lib/vlyo/store";
import type { Order, OrderStatus, PaymentMethod } from "@/lib/vlyo/types";
import { fmtDate, inr } from "@/lib/vlyo/format";
import { within } from "@/lib/vlyo/selectors";
import { exportCsv } from "@/lib/admin-csv";
import { adminHead } from "@/lib/admin-meta";

export const Route = createFileRoute("/admin/orders")({
  head: () => adminHead("Orders", "Manage VYLO purchases, manual orders, receipts and refunds."),
  component: Page,
});
const statuses: OrderStatus[] = ["paid", "pending", "failed", "refunded", "cancelled"];
const methods: PaymentMethod[] = ["UPI", "Card", "Net banking", "Wallet", "PayPal"];
type Manual = { userId: string; productId: string; qty: number; method: PaymentMethod; status: OrderStatus };
const blank: Manual = { userId: "", productId: "", qty: 1, method: "UPI", status: "pending" };
function Page() {
  const db = useDB();
  const actions = useActions();
  const confirm = useConfirm();
  const [creating, setCreating] = useState(false);
  const [viewId, setViewId] = useState<string | null>(null);
  const view = db.orders.find((o) => o.id === viewId);
  useRecordIntent("orders", { onOpen: setViewId, onCreate: () => setCreating(true) });
  const payment = view && db.payments.find((p) => p.orderId === view.id);
  const sum = (rows: Order[]) => rows.reduce((s, o) => s + o.amount, 0);
  const transition = (id: string, status: OrderStatus, note: string) => {
    const current = actions.getState().orders.find((o) => o.id === id);
    if (!current || (status === "refunded" ? current.status !== "paid" : current.status !== "pending")) return false;
    actions.update("orders", id, (o) => ({ status, history: [...o.history, { status, at: new Date().toISOString(), note }] }));
    actions
      .getState()
      .payments.filter((p) => p.orderId === id && (status !== "refunded" || p.status === "success"))
      .forEach((p) => {
        if (status === "paid") actions.update("payments", p.id, { status: "success", failureReason: "" });
        if (status === "refunded") actions.update("payments", p.id, { status: "refunded" });
        // Payments have no cancelled state: a cancelled pending attempt becomes failed.
        if (status === "cancelled" && p.status === "pending")
          actions.update("payments", p.id, { status: "failed", failureReason: "Order cancelled by administrator" });
      });
    return true;
  };
  const refund = (rows: Order[]) => {
    const eligible = rows.filter((o) => o.status === "paid");
    if (!eligible.length) {
      toast.error("Select paid orders to refund");
      return;
    }
    confirm({
      title: `Refund ${eligible.length} paid order(s)?`,
      description: `${inr(sum(eligible))}. This updates the preview ledger only; no money is moved.`,
      destructive: true,
      input: { label: "Refund reason", required: true },
      onConfirm: (reason) => {
        const count = eligible.filter((o) => transition(o.id, "refunded", reason)).length;
        toast.success(`${count} order(s) refunded`);
      },
    });
  };
  const columns: Column<Order>[] = [
    { id: "id", header: "Order ID", cell: (o) => <span className="font-mono text-xs">{o.id}</span>, sort: (o) => o.id },
    {
      id: "customer",
      header: "Customer",
      cell: (o) => <UserCell userId={o.userId} />,
      csv: (o) => db.users.find((u) => u.id === o.userId)?.email ?? o.userId,
    },
    {
      id: "items",
      header: "Items",
      cell: (o) => o.items.map((i) => `${i.name} × ${i.qty}`).join(", "),
      csv: (o) => o.items.map((i) => `${i.name} × ${i.qty}`).join(", "),
    },
    { id: "amount", header: "Amount", cell: (o) => inr(o.amount), sort: (o) => o.amount },
    { id: "method", header: "Method", cell: (o) => o.method, sort: (o) => o.method },
    { id: "status", header: "Status", cell: (o) => <StatusBadge value={o.status} />, sort: (o) => o.status },
    { id: "date", header: "Date", cell: (o) => fmtDate(o.createdAt), sort: (o) => o.createdAt },
  ];
  const fields: FieldDef<Manual>[] = [
    {
      name: "userId",
      label: "Customer",
      type: "select",
      required: true,
      options: db.users.map((u) => ({ value: u.id, label: `${u.name} · ${u.email}` })),
    },
    {
      name: "productId",
      label: "Product",
      type: "select",
      required: true,
      options: db.storeProducts
        .filter((p) => p.availability === "available")
        .map((p) => ({ value: p.id, label: `${p.name} · ${inr(p.price)}` })),
    },
    {
      name: "qty",
      label: "Quantity",
      type: "number",
      min: 1,
      required: true,
      validate: (v) => (Number.isSafeInteger(v) ? null : "Enter a whole quantity"),
    },
    { name: "method", label: "Payment method", type: "select", options: opts(methods) },
    {
      name: "status",
      label: "Status",
      type: "select",
      options: opts(statuses.filter((s) => s !== "refunded")),
      hint: "Refunds must reference an existing paid order.",
    },
  ];
  return (
    <>
      <PageHeader
        title="Orders"
        sub="Purchases across memberships, cosmetics and bundles."
        actions={
          <button className={btnPrimary} onClick={() => setCreating(true)}>
            Create manual order
          </button>
        }
      />
      <StatStrip>
        <MiniStat label="Orders · 30 days" value={db.orders.filter((o) => within(o.createdAt, 30)).length} />
        <MiniStat
          label="Paid revenue · 30 days"
          value={inr(sum(db.orders.filter((o) => o.status === "paid" && within(o.createdAt, 30))))}
        />
        <MiniStat label="Pending" value={db.orders.filter((o) => o.status === "pending").length} />
        <MiniStat label="Failed" value={db.orders.filter((o) => o.status === "failed").length} />
        <MiniStat label="Refunded amount" value={inr(sum(db.orders.filter((o) => o.status === "refunded")))} />
      </StatStrip>
      <DataTable
        rows={db.orders}
        columns={columns}
        search={(o) =>
          `${o.id} ${o.items.map((i) => i.name).join(" ")} ${db.users.find((u) => u.id === o.userId)?.email} ${db.users.find((u) => u.id === o.userId)?.name}`
        }
        date={(o) => o.createdAt}
        exportName="vylo-orders"
        initialSort={{ id: "date", desc: true }}
        tabs={[
          { value: "all", label: "All", filter: () => true },
          ...statuses.map((s) => ({ value: s, label: s[0]!.toUpperCase() + s.slice(1), filter: (o: Order) => o.status === s })),
        ]}
        filters={[
          { id: "method", label: "Payment method", options: opts(methods), get: (o) => o.method },
          {
            id: "category",
            label: "Product category",
            options: opts(["Membership", "Cosmetic", "Bundle"]),
            get: (o) =>
              o.items.flatMap((i) => {
                const p = db.storeProducts.find((p) => p.id === i.productId);
                return p ? [p.category] : [];
              }),
          },
        ]}
        onRowClick={(o) => setViewId(o.id)}
        rowActions={[
          { label: "View", onSelect: (o) => setViewId(o.id) },
          {
            label: "Mark as paid",
            hidden: (o) => o.status !== "pending",
            onSelect: (o) =>
              confirm({
                title: "Mark order as paid?",
                description: "The linked payment will also be marked successful in this preview.",
                onConfirm: () => {
                  if (transition(o.id, "paid", "Payment verified by administrator")) toast.success("Order marked paid");
                  else toast.error("Order is no longer pending");
                },
              }),
          },
          { label: "Refund", hidden: (o) => o.status !== "paid", onSelect: (o) => refund([o]) },
          {
            label: "Cancel",
            hidden: (o) => o.status !== "pending",
            onSelect: (o) =>
              confirm({
                title: "Cancel pending order?",
                destructive: true,
                onConfirm: () => {
                  if (transition(o.id, "cancelled", "Cancelled by administrator")) toast.success("Order cancelled");
                  else toast.error("Order is no longer pending");
                },
              }),
          },
          {
            label: "Resend receipt",
            onSelect: (o) => {
              actions.log({
                action: "update",
                module: "orders",
                recordId: o.id,
                recordLabel: o.id,
                summary: "Receipt resend simulated",
                before: "",
                after: "",
              });
              toast.success("Receipt resend logged — preview only");
            },
          },
          {
            label: "Delete",
            destructive: true,
            onSelect: (o) =>
              confirm({
                title: `Delete ${o.id}?`,
                description: "Payment records are retained for accounting.",
                destructive: true,
                onConfirm: () => {
                  actions.remove("orders", o.id);
                  toast.success("Order deleted");
                },
              }),
          },
        ]}
        bulkActions={[
          {
            label: "Export selected",
            onRun: (rows) => {
              exportCsv("vylo-selected-orders", rows);
              actions.log({
                action: "export",
                module: "orders",
                recordId: "orders",
                recordLabel: "Orders",
                summary: `Exported ${rows.length} orders`,
                before: "",
                after: "",
              });
              toast.success("Selected orders exported");
            },
          },
          { label: "Refund paid", destructive: true, onRun: refund },
        ]}
        empty={{ title: "No orders found", description: "Adjust filters or create a manual VYLO order." }}
      />
      <FormModal
        open={creating}
        onOpenChange={setCreating}
        title="Create manual order"
        fields={fields}
        initial={blank}
        onSubmit={(v) => {
          const p = actions.getState().storeProducts.find((p) => p.id === v.productId);
          const user = actions.getState().users.find((u) => u.id === v.userId);
          if (!p || !user) return "Select an existing customer and product";
          if (p.availability !== "available" || (p.stock !== -1 && v.qty > p.stock))
            return "Product is unavailable or quantity exceeds stock";
          if (v.status === "refunded") return "Create a paid order before refunding it";
          const id = newId("ORD");
          const at = new Date().toISOString();
          const amount = p.price * v.qty;
          actions.create("orders", {
            id,
            userId: v.userId,
            items: [{ productId: p.id, name: p.name, qty: v.qty, price: p.price }],
            amount,
            method: v.method,
            status: v.status,
            createdAt: at,
            history: [{ status: v.status, at, note: "Manual order created by administrator" }],
          });
          if (v.status !== "cancelled")
            actions.create("payments", {
              id: newId("PAY"),
              orderId: id,
              userId: v.userId,
              amount,
              provider: v.method === "PayPal" ? "PayPal" : "Razorpay",
              method: v.method,
              status: v.status === "paid" ? "success" : v.status,
              reference: newId("MANUAL"),
              createdAt: at,
              failureReason: v.status === "failed" ? "Manual payment recorded as failed" : "",
            });
          setCreating(false);
          toast.success("Manual order created");
          return undefined;
        }}
      >
        {(v) => (
          <p className="text-sm text-muted-foreground">
            Order total: {inr((db.storeProducts.find((p) => p.id === v.productId)?.price ?? 0) * v.qty)}
          </p>
        )}
      </FormModal>
      <DetailSheet
        open={!!view}
        onOpenChange={(open) => {
          if (!open) setViewId(null);
        }}
        title={view?.id ?? "Order"}
        tabs={
          view
            ? [
                {
                  value: "summary",
                  label: "Summary",
                  content: (
                    <div className="space-y-5">
                      <DataTable
                        rows={view.items.map((i, n) => ({ ...i, id: `${n}` }))}
                        columns={[
                          { id: "name", header: "Item", cell: (i) => i.name },
                          { id: "qty", header: "Qty", cell: (i) => i.qty },
                          { id: "price", header: "Unit price", cell: (i) => inr(i.price) },
                          { id: "total", header: "Total", cell: (i) => inr(i.price * i.qty) },
                        ]}
                      />
                      <KeyValues
                        items={[
                          { label: "Customer", value: <UserCell userId={view.userId} /> },
                          { label: "Total", value: inr(view.amount) },
                          { label: "Payment method", value: view.method },
                          { label: "Status", value: view.status },
                        ]}
                      />
                    </div>
                  ),
                },
                {
                  value: "payment",
                  label: "Payment",
                  content: payment ? (
                    <KeyValues items={Object.entries(payment).map(([label, value]) => ({ label, value: String(value) }))} />
                  ) : (
                    <p>No linked payment record.</p>
                  ),
                },
                {
                  value: "history",
                  label: "History",
                  content: <Timeline items={view.history.map((h, n) => ({ id: `${n}`, title: h.status, at: h.at, body: h.note }))} />,
                },
              ]
            : []
        }
      />
    </>
  );
}
