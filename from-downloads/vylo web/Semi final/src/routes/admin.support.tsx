import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader, StatusBadge, btnPrimary, btnSoft, inputCls, textareaCls } from "@/components/admin/ui";
import {
  DataTable,
  DetailSheet,
  FormModal,
  KeyValues,
  UserCell,
  AdminCell,
  MiniStat,
  StatStrip,
  opts,
  useConfirm,
  useRecordIntent,
  type Column,
  type FieldDef,
} from "@/components/admin/kit";
import { useDB, useActions, newId } from "@/lib/vlyo/store";
import { type Ticket } from "@/lib/vlyo/types";
import { within } from "@/lib/vlyo/selectors";
import { ago, fmtDateTime } from "@/lib/vlyo/format";
import { adminHead } from "@/lib/admin-meta";
export const Route = createFileRoute("/admin/support")({
  head: () => adminHead("Support", "Manage VLYO player support conversations, internal notes and customer account context."),
  component: Page,
});
const CATEGORIES: Ticket["category"][] = ["Launcher", "Client", "Billing", "Account", "Store", "Servers", "Esports", "Android"];
const PRIORITIES: Ticket["priority"][] = ["low", "medium", "high", "urgent"];
const STATUSES: Ticket["status"][] = ["open", "in_progress", "pending", "resolved", "closed"];
type Values = Pick<Ticket, "userId" | "subject" | "category" | "priority"> & { message: string };
const blank: Values = { userId: "", subject: "", category: "Launcher", priority: "medium", message: "" };
function Page() {
  const db = useDB(),
    actions = useActions(),
    confirm = useConfirm();
  const [viewId, setViewId] = useState<string | null>(null),
    [creating, setCreating] = useState(false),
    [reply, setReply] = useState(""),
    [note, setNote] = useState("");
  const view = db.tickets.find((t) => t.id === viewId),
    customer = db.users.find((u) => u.id === view?.userId),
    agents = db.admins.filter((a) => a.status === "active" && ["role-support", "role-admin", "role-super"].includes(a.roleId));
  const open = (id: string) => {
    setViewId(id);
    setReply("");
    setNote("");
  };
  useRecordIntent("support", { onOpen: open, onCreate: () => setCreating(true) });
  const patch = (t: Ticket, p: Partial<Ticket>) => {
    actions.update("tickets", t.id, { ...p, updatedAt: new Date().toISOString() });
    toast.success("Ticket updated");
  };
  const change = (t: Ticket, status: Ticket["status"]) =>
    confirm({
      title: `Mark ticket ${status.replaceAll("_", " ")}?`,
      ...(status === "resolved" ? { input: { label: "Resolution note", required: true } } : {}),
      onConfirm: (resolution) => patch(t, { status, ...(status === "resolved" ? { resolution } : {}) }),
    });
  const send = (resolve: boolean) => {
    if (!view || !reply.trim()) {
      toast.error("Write a reply first");
      return;
    }
    const ticket = view,
      body = reply.trim();
    const run = () => {
      const at = new Date().toISOString();
      actions.update("tickets", ticket.id, (t) => ({
        messages: [
          ...t.messages,
          {
            id: newId("MSG"),
            from: "staff",
            authorName: db.admins.find((a) => a.id === db.currentAdminId)?.name ?? "VLYO Support",
            body,
            at,
          },
        ],
        status: resolve ? "resolved" : "in_progress",
        resolution: resolve ? body : t.resolution,
        updatedAt: at,
      }));
      setReply("");
      toast.success(resolve ? "Reply sent and ticket resolved" : "Reply sent");
    };
    if (resolve) confirm({ title: "Send reply and resolve ticket?", onConfirm: run });
    else run();
  };
  const firstResponses = db.tickets.flatMap((t) => {
    const first = t.messages.filter((m) => m.from === "staff").sort((a, b) => a.at.localeCompare(b.at))[0];
    return first ? [Math.max(0, (Date.parse(first.at) - Date.parse(t.createdAt)) / 60000)] : [];
  });
  const columns: Column<Ticket>[] = [
    {
      id: "subject",
      header: "Subject / ID",
      cell: (t) => (
        <div>
          <p className="font-medium">{t.subject}</p>
          <p className="text-xs text-muted-foreground">{t.id}</p>
        </div>
      ),
      sort: (t) => t.subject,
    },
    { id: "customer", header: "Customer", cell: (t) => <UserCell userId={t.userId} /> },
    { id: "category", header: "Category", cell: (t) => t.category },
    { id: "priority", header: "Priority", cell: (t) => <StatusBadge value={t.priority} /> },
    { id: "status", header: "Status", cell: (t) => <StatusBadge value={t.status} /> },
    { id: "assignee", header: "Assignee", cell: (t) => <AdminCell adminId={t.assigneeId} /> },
    { id: "updated", header: "Updated", cell: (t) => ago(t.updatedAt), sort: (t) => t.updatedAt },
  ];
  const fields: FieldDef<Values>[] = [
    {
      name: "userId",
      label: "Customer",
      required: true,
      type: "select",
      options: db.users.map((u) => ({ value: u.id, label: `${u.name} · ${u.id}` })),
    },
    { name: "subject", label: "Subject", required: true },
    { name: "category", label: "Category", type: "select", required: true, options: opts(CATEGORIES) },
    { name: "priority", label: "Priority", type: "select", required: true, options: opts(PRIORITIES) },
    { name: "message", label: "Customer message", type: "textarea", required: true },
  ];
  return (
    <>
      <PageHeader
        title="Support"
        sub="Help players with VLYO launchers, memberships, Global SMP and esports."
        actions={
          <button className={btnPrimary} onClick={() => setCreating(true)}>
            Create ticket
          </button>
        }
      />
      <StatStrip>
        {[
          ["Open", db.tickets.filter((t) => t.status === "open").length],
          ["In progress", db.tickets.filter((t) => t.status === "in_progress").length],
          ["Pending customer", db.tickets.filter((t) => t.status === "pending").length],
          ["Urgent", db.tickets.filter((t) => t.priority === "urgent" && !["resolved", "closed"].includes(t.status)).length],
          ["Resolved in 7d", db.tickets.filter((t) => t.status === "resolved" && within(t.updatedAt, 7)).length],
          [
            "Avg first response",
            firstResponses.length
              ? `${Math.round(firstResponses.reduce((s, n) => s + n, 0) / firstResponses.length)} min`
              : "No staff replies",
          ],
        ].map(([label, value]) => (
          <MiniStat key={label} label={String(label)} value={value} />
        ))}
      </StatStrip>
      <DataTable
        rows={db.tickets}
        columns={columns}
        exportName="vlyo-support"
        search={(t) => `${t.subject} ${t.id} ${db.users.find((u) => u.id === t.userId)?.name ?? t.userId}`}
        tabs={[
          ...STATUSES.map((s) => ({
            value: s,
            label: s === "pending" ? "Pending customer" : s.replaceAll("_", " "),
            filter: (t: Ticket) => t.status === s,
          })),
          { value: "all", label: "All", filter: () => true },
        ]}
        filters={[
          { id: "category", label: "Category", options: opts(CATEGORIES), get: (t) => t.category },
          { id: "priority", label: "Priority", options: opts(PRIORITIES), get: (t) => t.priority },
          {
            id: "assignee",
            label: "Assignee",
            options: [{ value: "unassigned", label: "Unassigned" }, ...agents.map((a) => ({ value: a.id, label: a.name }))],
            get: (t) => t.assigneeId || "unassigned",
          },
        ]}
        onRowClick={(t) => open(t.id)}
        rowActions={[
          { label: "View", onSelect: (t) => open(t.id) },
          {
            label: "Assign to me",
            onSelect: (t) => confirm({ title: "Assign this ticket to you?", onConfirm: () => patch(t, { assigneeId: db.currentAdminId }) }),
          },
          { label: "Resolve", hidden: (t) => ["resolved", "closed"].includes(t.status), onSelect: (t) => change(t, "resolved") },
          { label: "Close", hidden: (t) => t.status === "closed", onSelect: (t) => change(t, "closed") },
          { label: "Reopen", hidden: (t) => !["resolved", "closed"].includes(t.status), onSelect: (t) => change(t, "open") },
          {
            label: "Delete",
            destructive: true,
            onSelect: (t) =>
              confirm({
                title: "Delete ticket and conversation?",
                destructive: true,
                onConfirm: () => {
                  actions.remove("tickets", t.id);
                  setViewId(null);
                  toast.success("Ticket deleted");
                },
              }),
          },
        ]}
      />
      <DetailSheet
        wide
        open={Boolean(view)}
        onOpenChange={(o) => {
          if (!o) setViewId(null);
        }}
        title={view?.subject ?? "Ticket"}
        subtitle={view?.id}
        badges={
          view && (
            <>
              <StatusBadge value={view.status} />
              <StatusBadge value={view.priority} />
            </>
          )
        }
        actions={
          view && (
            <>
              <button
                className={btnSoft}
                onClick={() =>
                  confirm({ title: "Assign this ticket to you?", onConfirm: () => patch(view, { assigneeId: db.currentAdminId }) })
                }
              >
                Assign to me
              </button>
              {!["resolved", "closed"].includes(view.status) && (
                <button className={btnPrimary} onClick={() => change(view, "resolved")}>
                  Resolve
                </button>
              )}
              {view.status !== "closed" && (
                <button className={btnSoft} onClick={() => change(view, "closed")}>
                  Close
                </button>
              )}
              {["resolved", "closed"].includes(view.status) && (
                <button className={btnSoft} onClick={() => change(view, "open")}>
                  Reopen
                </button>
              )}
            </>
          )
        }
        tabs={
          view
            ? [
                {
                  value: "conversation",
                  label: "Conversation",
                  content: (
                    <div className="space-y-4">
                      {view.messages.map((m) => (
                        <article
                          key={m.id}
                          className={`max-w-[90%] rounded-xl border border-border p-4 ${m.from === "staff" ? "ml-auto bg-brand-3/10" : "bg-muted"}`}
                        >
                          <p className="text-xs text-muted-foreground">
                            {m.authorName} · {fmtDateTime(m.at)}
                          </p>
                          <p className="mt-2 whitespace-pre-wrap">{m.body}</p>
                        </article>
                      ))}
                      <label className="block">
                        Reply
                        <textarea className={textareaCls} value={reply} onChange={(e) => setReply(e.target.value)} rows={4} />
                      </label>
                      <div className="flex flex-wrap gap-2">
                        <button className={btnPrimary} onClick={() => send(false)}>
                          Send reply
                        </button>
                        <button className={btnSoft} onClick={() => send(true)}>
                          Send & resolve
                        </button>
                      </div>
                    </div>
                  ),
                },
                {
                  value: "notes",
                  label: "Internal notes",
                  count: view.notes.length,
                  content: (
                    <div className="space-y-4">
                      {view.notes.map((n) => (
                        <article key={n.id} className="rounded-xl border border-border p-4">
                          <AdminCell adminId={n.authorId} />
                          <p className="whitespace-pre-wrap">{n.body}</p>
                          <p className="text-xs text-muted-foreground">{fmtDateTime(n.at)}</p>
                        </article>
                      ))}
                      <label>
                        Internal note
                        <textarea className={textareaCls} value={note} onChange={(e) => setNote(e.target.value)} />
                      </label>
                      <button
                        className={btnPrimary}
                        onClick={() => {
                          if (!note.trim()) {
                            toast.error("Write an internal note");
                            return;
                          }
                          const at = new Date().toISOString();
                          actions.update("tickets", view.id, (t) => ({
                            notes: [...t.notes, { id: newId("NOTE"), authorId: db.currentAdminId, body: note.trim(), at }],
                            updatedAt: at,
                          }));
                          setNote("");
                          toast.success("Internal note added");
                        }}
                      >
                        Add note
                      </button>
                    </div>
                  ),
                },
                {
                  value: "customer",
                  label: "Customer",
                  content: (
                    <div className="space-y-5">
                      <UserCell userId={view.userId} />
                      <KeyValues
                        items={[
                          { label: "VLYO ID", value: view.userId },
                          { label: "Edition", value: customer?.edition },
                          { label: "Email", value: customer?.email },
                          { label: "Orders", value: db.orders.filter((o) => o.userId === view.userId).length },
                          {
                            label: "Devices",
                            value: db.devices
                              .filter((d) => d.userId === view.userId)
                              .map((d) => `${d.name} (${d.os})`)
                              .join(", "),
                          },
                        ]}
                      />
                      <div className="flex flex-wrap gap-2">
                        <Link
                          className={btnSoft}
                          to="/admin/users"
                          onClick={() => actions.setIntent({ module: "users", action: "open", id: view.userId })}
                        >
                          Open user
                        </Link>
                        <Link className={btnSoft} to="/admin/orders">
                          Orders
                        </Link>
                        <Link className={btnSoft} to="/admin/devices">
                          Devices
                        </Link>
                      </div>
                    </div>
                  ),
                },
                {
                  value: "details",
                  label: "Details",
                  content: (
                    <div className="space-y-4">
                      {(
                        [
                          { key: "category", label: "Category", options: opts(CATEGORIES) },
                          { key: "priority", label: "Priority", options: opts(PRIORITIES) },
                          { key: "status", label: "Status", options: opts(STATUSES) },
                          {
                            key: "assigneeId",
                            label: "Assignee",
                            options: [{ value: "", label: "Unassigned" }, ...agents.map((a) => ({ value: a.id, label: a.name }))],
                          },
                        ] as const
                      ).map((f) => (
                        <label key={f.key} className="block">
                          {f.label}
                          <select
                            className={inputCls}
                            value={view[f.key]}
                            onChange={(e) => {
                              const value = e.target.value;
                              if (f.key === "status") change(view, value as Ticket["status"]);
                              else confirm({ title: `Update ${f.label.toLowerCase()}?`, onConfirm: () => patch(view, { [f.key]: value }) });
                            }}
                          >
                            {f.options.map((o) => (
                              <option key={o.value} value={o.value}>
                                {o.label}
                              </option>
                            ))}
                          </select>
                        </label>
                      ))}
                      <KeyValues
                        items={[
                          { label: "Created", value: fmtDateTime(view.createdAt) },
                          { label: "Updated", value: fmtDateTime(view.updatedAt) },
                          { label: "Resolution", value: view.resolution },
                        ]}
                      />
                    </div>
                  ),
                },
              ]
            : []
        }
      />
      {creating && (
        <FormModal
          open
          onOpenChange={setCreating}
          title="Create support ticket"
          initial={blank}
          fields={fields}
          onSubmit={(v) => {
            const user = db.users.find((u) => u.id === v.userId);
            if (!user) return "Choose an existing customer";
            const at = new Date().toISOString();
            actions.create("tickets", {
              id: newId("TKT"),
              subject: v.subject.trim(),
              userId: v.userId,
              category: v.category,
              priority: v.priority,
              status: "open",
              assigneeId: "",
              createdAt: at,
              updatedAt: at,
              messages: [{ id: newId("MSG"), from: "user", authorName: user.name, body: v.message.trim(), at }],
              notes: [],
              resolution: "",
            });
            setCreating(false);
            toast.success("Support ticket created");
           return undefined; }}
        />
      )}
    </>
  );
}
