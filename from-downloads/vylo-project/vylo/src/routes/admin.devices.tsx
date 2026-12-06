import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader, StatusBadge, btnPrimary } from "@/components/admin/ui";
import {
  DataTable,
  FormModal,
  DetailSheet,
  KeyValues,
  UserCell,
  MiniStat,
  StatStrip,
  opts,
  useConfirm,
  useRecordIntent,
  type Column,
  type FieldDef,
} from "@/components/admin/kit";
import { useDB, useActions, newId } from "@/lib/vlyo/store";
import { type Device, type DeviceStatus } from "@/lib/vlyo/types";
import { ago, fmtDate, fmtDateTime } from "@/lib/vlyo/format";
import { adminHead } from "@/lib/admin-meta";
export const Route = createFileRoute("/admin/devices")({
  head: () => adminHead("Devices", "Inspect registered VYLO launchers, device activity and owner access."),
  component: Page,
});
type Values = Pick<Device, "userId" | "name" | "platform" | "os" | "launcherVersion">;
const blank: Values = { userId: "", name: "", platform: "Windows", os: "Windows 11 24H2", launcherVersion: "2.4.0" };
const statuses: DeviceStatus[] = ["active", "inactive", "flagged", "revoked"];
const hash = (id: string) => Array.from(id).reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
function Page() {
  const { devices, users } = useDB();
  const actions = useActions();
  const confirm = useConfirm();
  const [editing, setEditing] = useState<Values | null>(null);
  const [viewId, setViewId] = useState<string | null>(null);
  const view = devices.find((d) => d.id === viewId);
  const owner = users.find((u) => u.id === view?.userId);
  const create = () => setEditing({ ...blank, userId: users[0]?.id ?? "" });
  useRecordIntent("devices", { onOpen: setViewId, onCreate: create });
  const fields: FieldDef<Values>[] = [
    {
      name: "userId",
      label: "Owner",
      type: "select",
      required: true,
      options: users.map((u) => ({ value: u.id, label: `${u.name} · ${u.id}` })),
    },
    { name: "name", label: "Device name", required: true },
    { name: "platform", label: "Platform", type: "select", options: opts(["Windows", "Android"]), required: true },
    { name: "os", label: "Operating system", required: true },
    {
      name: "launcherVersion",
      label: "Launcher version",
      required: true,
      validate: (v) => (/^\d+\.\d+\.\d+(?:[-+][\w.-]+)?$/.test(String(v)) ? null : "Enter a version such as 2.4.0"),
    },
  ];
  const status = (d: Device, next: DeviceStatus) => {
    actions.update("devices", d.id, { status: next });
    toast.success(`${d.name}: ${next}`);
  };
  const revoke = (rows: Device[]) =>
    confirm({
      title: `Revoke ${rows.length} devices?`,
      description: "These launchers will lose access until restored by an administrator.",
      destructive: true,
      onConfirm: () => {
        actions.updateMany(
          "devices",
          rows.map((d) => d.id),
          { status: "revoked" },
        );
        toast.success("Device access revoked");
      },
    });
  const columns: Column<Device>[] = [
    {
      id: "name",
      header: "Device",
      sort: (d) => d.name,
      cell: (d) => (
        <div className="min-w-44">
          <p className="font-medium">{d.name}</p>
          <p className="font-mono text-xs text-muted-foreground">{d.deviceId}</p>
        </div>
      ),
    },
    {
      id: "owner",
      header: "Owner",
      csv: (d) => users.find((u) => u.id === d.userId)?.name ?? d.userId,
      cell: (d) => <UserCell userId={d.userId} />,
    },
    { id: "os", header: "OS", sort: (d) => d.os, cell: (d) => d.os },
    { id: "version", header: "Launcher", sort: (d) => d.launcherVersion, cell: (d) => d.launcherVersion },
    { id: "registered", header: "Registered", sort: (d) => d.registeredAt, cell: (d) => fmtDate(d.registeredAt) },
    { id: "active", header: "Last active", sort: (d) => d.lastActiveAt, cell: (d) => ago(d.lastActiveAt) },
    { id: "sessions", header: "Sessions", sort: (d) => d.sessions, cell: (d) => d.sessions },
    { id: "status", header: "Status", sort: (d) => d.status, cell: (d) => <StatusBadge value={d.status} /> },
  ];
  return (
    <div className="space-y-6">
      <PageHeader
        title="Devices"
        sub="Manage launcher registrations and investigate suspicious activity."
        actions={
          <button className={btnPrimary} onClick={create}>
            Register device
          </button>
        }
      />
      <StatStrip>
        <MiniStat label="Registered" value={devices.length} />
        <MiniStat label="Active" value={devices.filter((d) => d.status === "active").length} />
        <MiniStat label="Flagged" value={devices.filter((d) => d.status === "flagged").length} />
        <MiniStat label="Revoked" value={devices.filter((d) => d.status === "revoked").length} />
        <MiniStat
          label="Android share"
          value={`${devices.length ? Math.round((devices.filter((d) => d.platform === "Android").length / devices.length) * 100) : 0}%`}
        />
      </StatStrip>
      <DataTable
        rows={devices}
        columns={columns}
        exportName="vylo-devices"
        search={(d) => `${d.name} ${d.deviceId} ${d.os} ${users.find((u) => u.id === d.userId)?.name ?? d.userId}`}
        date={(d) => d.registeredAt}
        onRowClick={(d) => setViewId(d.id)}
        tabs={[
          { value: "all", label: "All", filter: () => true },
          ...statuses.map((s) => ({ value: s, label: s.replace(/^./, (c) => c.toUpperCase()), filter: (d: Device) => d.status === s })),
        ]}
        filters={[
          { id: "platform", label: "Platform", options: opts(["Windows", "Android"]), get: (d) => d.platform },
          { id: "os", label: "OS", options: opts([...new Set(devices.map((d) => d.os))].sort()), get: (d) => d.os },
          {
            id: "version",
            label: "Launcher version",
            options: opts([...new Set(devices.map((d) => d.launcherVersion))].sort()),
            get: (d) => d.launcherVersion,
          },
        ]}
        bulkActions={[{ label: "Revoke", destructive: true, onRun: revoke }]}
        rowActions={[
          { label: "View", onSelect: (d) => setViewId(d.id) },
          { label: "Flag", hidden: (d) => d.status === "flagged" || d.status === "revoked", onSelect: (d) => status(d, "flagged") },
          { label: "Unflag", hidden: (d) => d.status !== "flagged", onSelect: (d) => status(d, "active") },
          { label: "Revoke", hidden: (d) => d.status === "revoked", onSelect: (d) => revoke([d]), destructive: true },
          {
            label: "Restore",
            hidden: (d) => d.status !== "revoked",
            onSelect: (d) =>
              confirm({
                title: `Restore ${d.name}?`,
                description: "The device will regain launcher access.",
                onConfirm: () => status(d, "active"),
              }),
          },
          {
            label: "Delete",
            destructive: true,
            onSelect: (d) =>
              confirm({
                title: `Delete ${d.name}?`,
                description: "Remove this device registration permanently.",
                destructive: true,
                onConfirm: () => {
                  actions.remove("devices", d.id);
                  if (viewId === d.id) setViewId(null);
                  toast.success("Device deleted");
                },
              }),
          },
        ]}
      />
      {editing && (
        <FormModal
          open
          onOpenChange={(o) => {
            if (!o) setEditing(null);
          }}
          title="Register device"
          fields={fields}
          initial={editing}
          onSubmit={(v) => {
            if (!users.some((u) => u.id === v.userId)) return "Select an existing owner";
            const now = new Date().toISOString();
            const id = newId("DEV");
            actions.create("devices", {
              ...v,
              id,
              deviceId: `VYLO-${id}`,
              registeredAt: now,
              lastActiveAt: now,
              sessions: 0,
              ip: "",
              status: "active",
            });
            toast.success("Device registered");
            setEditing(null);
           return undefined; }}
        />
      )}
      <DetailSheet
        open={!!view}
        onOpenChange={(o) => {
          if (!o) setViewId(null);
        }}
        title={view?.name ?? "Device"}
        subtitle={view?.deviceId}
        tabs={
          view
            ? [
                {
                  value: "overview",
                  label: "Overview",
                  content: (
                    <KeyValues
                      items={[
                        { label: "Owner", value: <UserCell userId={view.userId} /> },
                        { label: "Status", value: <StatusBadge value={view.status} /> },
                        { label: "Platform", value: view.platform },
                        { label: "OS", value: view.os },
                        { label: "Launcher", value: view.launcherVersion },
                        { label: "IP address", value: <code>{view.ip || "Not recorded"}</code> },
                        { label: "Registered", value: fmtDateTime(view.registeredAt) },
                        { label: "Last active", value: fmtDateTime(view.lastActiveAt) },
                        { label: "Lifetime sessions", value: view.sessions },
                      ]}
                    />
                  ),
                },
                {
                  value: "sessions",
                  label: "Sessions",
                  content: (
                    <div className="space-y-4">
                      <p className="text-xs text-muted-foreground">Sample sessions; not live data.</p>
                      {Array.from({ length: Math.min(8, view.sessions) }, (_, i) => {
                        const h = hash(view.id);
                        const start = new Date(
                          Math.max(Date.parse(view.registeredAt), Date.parse(view.lastActiveAt) - i * (3 + (h % 17)) * 3600000),
                        ).toISOString();
                        return (
                          <div key={i} className="rounded-xl border border-border p-4">
                            <KeyValues
                              items={[
                                { label: "Started", value: fmtDateTime(start) },
                                { label: "Duration", value: `${12 + ((h + i * 17) % 150)} min` },
                                { label: "IP", value: view.ip || `192.0.2.${1 + ((h + i) % 254)}` },
                                { label: "Launcher", value: view.launcherVersion },
                              ]}
                            />
                          </div>
                        );
                      })}
                      {!view.sessions && <p>No sessions recorded.</p>}
                    </div>
                  ),
                },
                {
                  value: "owner",
                  label: "Owner",
                  content: (
                    <div className="space-y-5">
                      {owner ? (
                        <KeyValues
                          items={[
                            { label: "Account", value: <UserCell userId={owner.id} /> },
                            { label: "Membership", value: owner.edition },
                            { label: "Status", value: owner.status },
                            { label: "Country", value: owner.country },
                          ]}
                        />
                      ) : (
                        <p>Owner account was removed.</p>
                      )}
                      <DataTable
                        title="Other devices"
                        rows={devices.filter((d) => d.userId === view.userId && d.id !== view.id)}
                        columns={columns.filter((c) => ["name", "os", "status"].includes(c.id))}
                        search={(d) => d.name}
                        exportName="owner-devices"
                        onRowClick={(d) => setViewId(d.id)}
                      />
                    </div>
                  ),
                },
              ]
            : []
        }
      />
    </div>
  );
}
