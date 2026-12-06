import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { adminHead } from "@/lib/admin-meta";
import { newId, useActions, useDB } from "@/lib/vlyo/store";
import type { MaintenanceWindow, ServiceHealth, ServiceState, SystemAlert } from "@/lib/vlyo/types";
import { ago, fmtDateTime } from "@/lib/vlyo/format";
import {
  DataTable,
  DetailSheet,
  FormModal,
  KeyValues,
  TrendChart,
  opts,
  useConfirm,
  useRecordIntent,
  type Column,
  type FieldDef,
} from "@/components/admin/kit";
import { PageHeader, Panel, StatusBadge, btnPrimary, btnSoft, inputCls } from "@/components/admin/ui";
import { Switch } from "@/components/ui/switch";

export const Route = createFileRoute("/admin/status")({
  head: () => adminHead("System status", "Monitor VYLO services, manage incidents and schedule maintenance."),
  component: StatusPage,
});

type AlertForm = Omit<SystemAlert, "id" | "createdAt" | "status">;
type MaintenanceForm = Omit<MaintenanceWindow, "id" | "status">;
const blankAlert: AlertForm = { title: "", serviceId: "", level: "warning", message: "" };
const blankMaintenance: MaintenanceForm = { title: "", serviceIds: [], startAt: "", endAt: "", notes: "" };
const states: ServiceState[] = ["operational", "degraded", "outage", "maintenance"];

function hash(id: string) {
  return [...id].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 17);
}

function history(service: ServiceHealth) {
  return Array.from({ length: 30 }, (_, index) => {
    const sample = (hash(service.id) + index * 17) % 100;
    const state: ServiceState = service.state === "operational" ? "operational" : sample < 18 ? service.state : "operational";
    return {
      day: `Day ${index + 1}`,
      state,
      latency: service.latencyMs + sample - 35 > 0 ? service.latencyMs + sample - 35 : 1,
    };
  });
}

function StatusPage() {
  const db = useDB();
  const actions = useActions();
  const confirm = useConfirm();
  const [alertForm, setAlertForm] = useState<{ values: AlertForm } | null>(null);
  const [maintenanceForm, setMaintenanceForm] = useState<{ id: string | null; values: MaintenanceForm } | null>(null);
  const [viewId, setViewId] = useState<string | null>(null);
  const [message, setMessage] = useState(db.settings.maintenanceMessage);
  const serviceView = db.services.find((service) => service.id === viewId);
  const alertView = db.alerts.find((alert) => alert.id === viewId);
  const maintenanceView = db.maintenance.find((window) => window.id === viewId);
  const serviceOptions = db.services.map((service) => ({ value: service.id, label: service.name }));
  const serviceName = (id: string) => db.services.find((service) => service.id === id)?.name ?? id;

  useRecordIntent("status", {
    onOpen: setViewId,
    onCreate: () => setAlertForm({ values: blankAlert }),
  });

  const overall = db.services.some((service) => service.state === "outage")
    ? "Major outage"
    : db.services.some((service) => service.state !== "operational")
      ? "Partial degradation"
      : "All systems operational";
  const overallState = overall === "Major outage" ? "outage" : overall === "Partial degradation" ? "degraded" : "operational";

  const alertFields: FieldDef<AlertForm>[] = [
    { name: "title", label: "Alert title", required: true, span: 2 },
    { name: "serviceId", label: "Service", type: "select", required: true, options: serviceOptions },
    { name: "level", label: "Level", type: "select", required: true, options: opts(["info", "warning", "critical"]) },
    { name: "message", label: "Message", type: "textarea", required: true },
  ];
  const maintenanceFields: FieldDef<MaintenanceForm>[] = [
    { name: "title", label: "Title", required: true, span: 2 },
    { name: "serviceIds", label: "Services", type: "multiselect", required: true, options: serviceOptions },
    { name: "startAt", label: "Start", type: "datetime", required: true },
    {
      name: "endAt",
      label: "End",
      type: "datetime",
      required: true,
      validate: (value, values) => {
        const start = Date.parse(values.startAt);
        const end = Date.parse(String(value));
        return !Number.isFinite(start) || !Number.isFinite(end) || end <= start ? "End must be after the start" : null;
      },
    },
    { name: "notes", label: "Player-facing notes", type: "textarea" },
  ];

  const changeState = (service: ServiceHealth, state: ServiceState) => {
    if (state === service.state) return;
    confirm({
      title: `Set ${service.name} to ${state}?`,
      description: "This changes the service state and the overall public status banner.",
      onConfirm: () => {
        actions.update("services", service.id, { state, checkedAt: new Date().toISOString() });
        toast.success(`${service.name}: ${state}`);
      },
    });
  };

  const changeAlert = (alert: SystemAlert, status: SystemAlert["status"]) =>
    confirm({
      title: status === "resolved" ? "Resolve alert?" : "Acknowledge alert?",
      description: alert.title,
      onConfirm: () => {
        actions.update("alerts", alert.id, { status });
        toast.success(status === "resolved" ? "Alert resolved" : "Alert acknowledged");
      },
    });

  const deleteAlert = (alert: SystemAlert) =>
    confirm({
      title: "Delete alert?",
      description: alert.title,
      destructive: true,
      onConfirm: () => {
        actions.remove("alerts", alert.id);
        if (viewId === alert.id) setViewId(null);
        toast.success("Alert deleted");
      },
    });

  const changeMaintenance = (window: MaintenanceWindow, status: MaintenanceWindow["status"]) =>
    confirm({
      title: `${status === "in_progress" ? "Start" : status === "completed" ? "Complete" : "Cancel"} maintenance?`,
      description: `${window.title}. This updates the window; service states are managed separately.`,
      onConfirm: () => {
        const now = new Date().toISOString();
        actions.update("maintenance", window.id, {
          status,
          ...(status === "in_progress" ? { startAt: now } : {}),
          ...(status === "completed" ? { endAt: now } : {}),
        });
        toast.success("Maintenance window updated");
      },
    });

  const deleteMaintenance = (window: MaintenanceWindow) =>
    confirm({
      title: "Delete maintenance window?",
      description: window.title,
      destructive: true,
      onConfirm: () => {
        actions.remove("maintenance", window.id);
        if (viewId === window.id) setViewId(null);
        toast.success("Maintenance window deleted");
      },
    });

  const alertColumns: Column<SystemAlert>[] = [
    {
      id: "title",
      header: "Alert",
      sort: (alert) => alert.title,
      cell: (alert) => (
        <div className="min-w-56">
          <p className="font-medium">{alert.title}</p>
          <p className="max-w-sm truncate text-xs text-muted-foreground">{alert.message}</p>
        </div>
      ),
    },
    { id: "service", header: "Service", sort: (alert) => serviceName(alert.serviceId), cell: (alert) => serviceName(alert.serviceId) },
    { id: "level", header: "Level", sort: (alert) => alert.level, cell: (alert) => <StatusBadge value={alert.level} /> },
    { id: "status", header: "Status", sort: (alert) => alert.status, cell: (alert) => <StatusBadge value={alert.status} /> },
    { id: "created", header: "Created", sort: (alert) => alert.createdAt, cell: (alert) => fmtDateTime(alert.createdAt) },
  ];
  const maintenanceColumns: Column<MaintenanceWindow>[] = [
    {
      id: "title",
      header: "Maintenance",
      sort: (window) => window.title,
      cell: (window) => <span className="font-medium">{window.title}</span>,
    },
    {
      id: "services",
      header: "Services",
      csv: (window) => window.serviceIds.map(serviceName).join(", "),
      cell: (window) => window.serviceIds.map(serviceName).join(", "),
    },
    { id: "start", header: "Start", sort: (window) => window.startAt, cell: (window) => fmtDateTime(window.startAt) },
    { id: "end", header: "End", sort: (window) => window.endAt, cell: (window) => fmtDateTime(window.endAt) },
    { id: "status", header: "Status", sort: (window) => window.status, cell: (window) => <StatusBadge value={window.status} /> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="System status"
        sub="Service health, incident response and planned maintenance."
        actions={
          <div className="flex flex-wrap gap-2">
            <button className={btnSoft} onClick={() => setMaintenanceForm({ id: null, values: blankMaintenance })}>
              Schedule maintenance
            </button>
            <button className={btnPrimary} onClick={() => setAlertForm({ values: blankAlert })}>
              Create alert
            </button>
          </div>
        }
      />

      <section className="rounded-2xl border border-border bg-card-premium p-5" aria-live="polite">
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge value={overallState} />
          <h2 className="text-xl font-semibold">{overall}</h2>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          {db.services.filter((service) => service.state === "operational").length} of {db.services.length} services operational. Health
          checks are simulated in this preview.
        </p>
      </section>

      <section aria-label="Service health" className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {db.services.map((service) => (
          <article key={service.id} className="min-w-0 rounded-2xl border border-border bg-card-premium p-4">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">{service.name}</h2>
              <StatusBadge value={service.state} />
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-muted-foreground">Uptime</p>
                <p className="font-semibold">{service.uptime}%</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Latency</p>
                <p className="font-semibold">{service.latencyMs} ms</p>
              </div>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">{service.region}</p>
            <p className="mt-1 text-xs text-muted-foreground" title={fmtDateTime(service.checkedAt)}>
              Checked {ago(service.checkedAt)}
            </p>
            <div className="my-4 flex gap-1" aria-label={`Illustrative 30-period uptime history for ${service.name}`}>
              {history(service).map((sample) => (
                <span
                  key={sample.day}
                  title={`${sample.day}: ${sample.state}`}
                  className={`h-6 min-w-0 flex-1 rounded-sm ${
                    sample.state === "operational" ? "bg-chart-2" : sample.state === "outage" ? "bg-destructive" : "bg-chart-3"
                  }`}
                />
              ))}
            </div>
            <div className="space-y-3">
              <label className="block">
                <span className="mb-1 block text-xs text-muted-foreground">Set state</span>
                <select
                  className={inputCls}
                  aria-label={`Set ${service.name} state`}
                  value={service.state}
                  onChange={(event) => changeState(service, event.target.value as ServiceState)}
                >
                  {states.map((state) => (
                    <option key={state} value={state}>
                      {state}
                    </option>
                  ))}
                </select>
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  className={btnSoft}
                  onClick={() => {
                    actions.update("services", service.id, { checkedAt: new Date().toISOString() });
                    toast.success(`${service.name}: ${service.latencyMs} ms`, {
                      description: "Simulated health check completed; service state is unchanged.",
                    });
                  }}
                >
                  Run health check
                </button>
                <button className={btnSoft} onClick={() => setViewId(service.id)}>
                  View history
                </button>
              </div>
            </div>
          </article>
        ))}
      </section>

      <Panel title="System alerts" sub="Track operational incidents and their resolution.">
        <DataTable
          rows={db.alerts}
          columns={alertColumns}
          search={(alert) => `${alert.title} ${alert.message} ${serviceName(alert.serviceId)}`}
          exportName="vylo-system-alerts"
          date={(alert) => alert.createdAt}
          tabs={[
            { value: "open", label: "Open", filter: (alert) => alert.status === "open" },
            { value: "acknowledged", label: "Acknowledged", filter: (alert) => alert.status === "acknowledged" },
            { value: "resolved", label: "Resolved", filter: (alert) => alert.status === "resolved" },
          ]}
          onRowClick={(alert) => setViewId(alert.id)}
          rowActions={[
            { label: "View", onSelect: (alert) => setViewId(alert.id) },
            { label: "Acknowledge", onSelect: (alert) => changeAlert(alert, "acknowledged"), hidden: (alert) => alert.status !== "open" },
            { label: "Resolve", onSelect: (alert) => changeAlert(alert, "resolved"), hidden: (alert) => alert.status === "resolved" },
            { label: "Delete", destructive: true, onSelect: deleteAlert },
          ]}
          empty={{ title: "No alerts in this state", description: "Other incident states are available in the tabs." }}
        />
      </Panel>

      <Panel
        title="Maintenance windows"
        sub="Plan service work and communicate interruptions."
        action={
          <button className={btnSoft} onClick={() => setMaintenanceForm({ id: null, values: blankMaintenance })}>
            Schedule maintenance
          </button>
        }
      >
        <DataTable
          rows={db.maintenance}
          columns={maintenanceColumns}
          search={(window) => `${window.title} ${window.notes} ${window.serviceIds.map(serviceName).join(" ")}`}
          exportName="vylo-maintenance"
          date={(window) => window.startAt}
          filters={[
            {
              id: "status",
              label: "Status",
              options: opts(["scheduled", "in_progress", "completed", "cancelled"]),
              get: (window) => window.status,
            },
          ]}
          onRowClick={(window) => setViewId(window.id)}
          rowActions={[
            { label: "View", onSelect: (window) => setViewId(window.id) },
            {
              label: "Start now",
              onSelect: (window) => changeMaintenance(window, "in_progress"),
              hidden: (window) => window.status !== "scheduled",
            },
            {
              label: "Complete",
              onSelect: (window) => changeMaintenance(window, "completed"),
              hidden: (window) => window.status !== "in_progress",
            },
            {
              label: "Cancel",
              onSelect: (window) => changeMaintenance(window, "cancelled"),
              hidden: (window) => window.status !== "scheduled" && window.status !== "in_progress",
            },
            { label: "Edit", onSelect: (window) => setMaintenanceForm({ id: window.id, values: { ...window } }) },
            { label: "Delete", destructive: true, onSelect: deleteMaintenance },
          ]}
          empty={{ title: "No maintenance windows", description: "Schedule work to keep players informed." }}
        />
      </Panel>

      <Panel title="Maintenance mode" sub="Global access notice, stored in site settings.">
        <div className="space-y-4">
          <label className="flex items-center justify-between gap-4">
            <span>
              <span className="block text-sm font-medium">Enable maintenance mode</span>
              <span className="block text-xs text-muted-foreground">
                Current setting: {db.settings.maintenanceMode ? "Enabled" : "Disabled"}
              </span>
            </span>
            <Switch
              checked={db.settings.maintenanceMode}
              onCheckedChange={(maintenanceMode) =>
                confirm({
                  title: maintenanceMode ? "Enable global maintenance mode?" : "Disable global maintenance mode?",
                  description: db.settings.maintenanceMessage,
                  onConfirm: () => {
                    actions.saveSingleton("settings", { maintenanceMode });
                    toast.success(maintenanceMode ? "Maintenance mode enabled" : "Maintenance mode disabled");
                  },
                })
              }
            />
          </label>
          <label className="block space-y-2">
            <span className="text-xs text-muted-foreground">Maintenance message</span>
            <input className={inputCls} value={message} onChange={(event) => setMessage(event.target.value)} />
          </label>
          <p className="text-xs text-muted-foreground">Saved message: {db.settings.maintenanceMessage}</p>
          <button
            className={btnSoft}
            disabled={message.trim() === db.settings.maintenanceMessage}
            onClick={() => {
              if (!message.trim()) {
                toast.error("Enter a maintenance message");
                return;
              }
              confirm({
                title: "Save maintenance message?",
                description: message.trim(),
                onConfirm: () => {
                  actions.saveSingleton("settings", { maintenanceMessage: message.trim() });
                  setMessage(message.trim());
                  toast.success("Maintenance message saved");
                },
              });
            }}
          >
            Save message
          </button>
        </div>
      </Panel>

      {alertForm && (
        <FormModal
          open
          title="Create alert"
          fields={alertFields}
          initial={alertForm.values}
          onOpenChange={(open) => {
            if (!open) setAlertForm(null);
          }}
          onSubmit={(values) => {
            if (!db.services.some((service) => service.id === values.serviceId)) return "Select an existing service";
            confirm({
              title: "Create operational alert?",
              description: values.title,
              onConfirm: () => {
                actions.create("alerts", {
                  ...values,
                  id: newId("ALT"),
                  status: "open",
                  createdAt: new Date().toISOString(),
                });
                setAlertForm(null);
                toast.success("Alert created");
              },
            });
           return undefined; }}
        />
      )}

      {maintenanceForm && (
        <FormModal
          open
          title={maintenanceForm.id ? "Edit maintenance" : "Schedule maintenance"}
          fields={maintenanceFields}
          initial={maintenanceForm.values}
          onOpenChange={(open) => {
            if (!open) setMaintenanceForm(null);
          }}
          onSubmit={(values) => {
            if (values.serviceIds.some((id) => !db.services.some((service) => service.id === id))) {
              return "Select existing services";
            }
            if (!maintenanceForm.id && Date.parse(values.startAt) <= Date.now()) {
              return "New maintenance windows must start in the future";
            }
            confirm({
              title: maintenanceForm.id ? "Save maintenance changes?" : "Schedule maintenance?",
              description: `${values.title} · ${fmtDateTime(values.startAt)}`,
              onConfirm: () => {
                if (maintenanceForm.id) actions.update("maintenance", maintenanceForm.id, values);
                else actions.create("maintenance", { ...values, id: newId("MW"), status: "scheduled" });
                setMaintenanceForm(null);
                toast.success("Maintenance window saved");
              },
            });
           return undefined; }}
        />
      )}

      <DetailSheet
        open={Boolean(serviceView || alertView || maintenanceView)}
        onOpenChange={(open) => {
          if (!open) setViewId(null);
        }}
        title={serviceView?.name ?? alertView?.title ?? maintenanceView?.title ?? "System detail"}
        tabs={
          serviceView
            ? [
                {
                  value: "history",
                  label: "History",
                  content: (
                    <div className="space-y-5">
                      <p className="text-xs text-muted-foreground">
                        Illustrative sample latency history; not live data.
                      </p>
                      <TrendChart data={history(serviceView)} x="day" series={[{ key: "latency", label: "Latency (ms)" }]} />
                      <KeyValues
                        items={[
                          { label: "Current state", value: <StatusBadge value={serviceView.state} /> },
                          { label: "Uptime", value: `${serviceView.uptime}%` },
                          { label: "Region", value: serviceView.region },
                          { label: "Last checked", value: fmtDateTime(serviceView.checkedAt) },
                        ]}
                      />
                    </div>
                  ),
                },
                {
                  value: "alerts",
                  label: "Related alerts",
                  content: (
                    <div className="space-y-4">
                      {!db.alerts.some((alert) => alert.serviceId === serviceView.id) && (
                        <p className="text-sm text-muted-foreground">No alerts recorded for this service.</p>
                      )}
                      {db.alerts
                        .filter((alert) => alert.serviceId === serviceView.id)
                        .map((alert) => (
                          <article key={alert.id} className="rounded-xl border border-border p-4">
                            <div className="mb-2 flex flex-wrap gap-2">
                              <StatusBadge value={alert.level} />
                              <StatusBadge value={alert.status} />
                            </div>
                            <h3 className="font-medium">{alert.title}</h3>
                            <p className="mt-2 text-sm text-muted-foreground">{alert.message}</p>
                          </article>
                        ))}
                    </div>
                  ),
                },
              ]
            : []
        }
      >
        {alertView && (
          <div className="space-y-5">
            <KeyValues
              items={[
                { label: "Service", value: serviceName(alertView.serviceId) },
                { label: "Level", value: <StatusBadge value={alertView.level} /> },
                { label: "Status", value: <StatusBadge value={alertView.status} /> },
                { label: "Created", value: fmtDateTime(alertView.createdAt) },
              ]}
            />
            <p className="whitespace-pre-wrap text-sm leading-7">{alertView.message}</p>
          </div>
        )}
        {maintenanceView && (
          <div className="space-y-5">
            <KeyValues
              items={[
                { label: "Services", value: maintenanceView.serviceIds.map(serviceName).join(", ") },
                { label: "Status", value: <StatusBadge value={maintenanceView.status} /> },
                { label: "Start", value: fmtDateTime(maintenanceView.startAt) },
                { label: "End", value: fmtDateTime(maintenanceView.endAt) },
              ]}
            />
            <p className="whitespace-pre-wrap text-sm leading-7">{maintenanceView.notes || "No additional maintenance notes."}</p>
          </div>
        )}
      </DetailSheet>
    </div>
  );
}
