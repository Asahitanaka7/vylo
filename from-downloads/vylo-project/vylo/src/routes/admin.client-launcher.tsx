import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { PageHeader, Panel, StatusBadge, btnPrimary, btnSoft } from "@/components/admin/ui";
import {
  DataTable,
  FormModal,
  DetailSheet,
  KeyValues,
  EditionBadge,
  opts,
  useConfirm,
  useRecordIntent,
  type Column,
  type FieldDef,
} from "@/components/admin/kit";
import { useDB, useActions, newId } from "@/lib/vlyo/store";
import { EDITIONS, type ClientProduct, type Feature, type Release } from "@/lib/vlyo/types";
import { fmtDate } from "@/lib/vlyo/format";
import { adminHead } from "@/lib/admin-meta";
export const Route = createFileRoute("/admin/client-launcher")({
  head: () => adminHead("Client & launcher", "Configure VYLO clients, launcher availability and membership feature access."),
  component: Page,
});
const mc = ["1.8.9", "1.12.2", "1.16.5", "1.20.1", "1.21.3", "1.21.4"];
type Values = Omit<ClientProduct, "id">;
const blank: Values = {
  name: "",
  kind: "client",
  platform: "Windows",
  tagline: "",
  description: "",
  minEdition: "Lite",
  mcVersions: ["1.21.3"],
  availability: "disabled",
  latestVersion: "1.0.0",
  autoUpdate: true,
  betaChannel: false,
  telemetry: false,
  maxDevices: 2,
};
const fields: FieldDef<Values>[] = [
  { name: "name", label: "Product name", required: true },
  { name: "kind", label: "Kind", type: "select", options: opts(["client", "launcher"]), required: true },
  { name: "platform", label: "Platform", type: "select", options: opts(["Windows", "Android"]), required: true },
  { name: "tagline", label: "Tagline", required: true },
  { name: "description", label: "Description", type: "textarea", required: true },
  {
    name: "availability",
    label: "Availability",
    type: "select",
    options: opts(["available", "beta", "coming_soon", "disabled"]),
    required: true,
  },
  { name: "minEdition", label: "Minimum edition", type: "select", options: opts(EDITIONS), required: true },
  { name: "mcVersions", label: "Minecraft versions", type: "multiselect", options: opts(mc), required: true },
  { name: "latestVersion", label: "Latest version", required: true },
  {
    name: "maxDevices",
    label: "Maximum devices",
    type: "number",
    min: 1,
    max: 100,
    step: 1,
    required: true,
    validate: (v) => (Number.isInteger(v) ? null : "Use a whole number"),
  },
  { name: "autoUpdate", label: "Automatic updates", type: "switch" },
  { name: "betaChannel", label: "Beta channel", type: "switch" },
  { name: "telemetry", label: "Telemetry", type: "switch" },
];
function Page() {
  const { clientProducts, features, releases, devices, users } = useDB();
  const actions = useActions();
  const confirm = useConfirm();
  const [editing, setEditing] = useState<{ id: string | null; values: Values } | null>(null);
  const [viewId, setViewId] = useState<string | null>(null);
  const view = clientProducts.find((p) => p.id === viewId);
  const create = () => setEditing({ id: null, values: blank });
  useRecordIntent("client", { onOpen: setViewId, onCreate: create });
  const configure = (p: ClientProduct) => setEditing({ id: p.id, values: { ...p } });
  const toggle = (p: ClientProduct) =>
    confirm({
      title: `${p.availability === "disabled" ? "Enable" : "Disable"} ${p.name}?`,
      description: "Availability controls whether members can access this product.",
      destructive: p.availability !== "disabled",
      onConfirm: () => {
        actions.update("clientProducts", p.id, { availability: p.availability === "disabled" ? "available" : "disabled" });
        toast.success("Product availability updated");
      },
    });
  const switches = (["autoUpdate", "betaChannel", "telemetry"] as const).map((key): Column<ClientProduct> => ({
    id: key,
    header: key === "autoUpdate" ? "Auto update" : key === "betaChannel" ? "Beta channel" : "Telemetry",
    csv: (p) => p[key],
    cell: (p) => (
      <Switch
        aria-label={`${key} for ${p.name}`}
        checked={p[key]}
        onCheckedChange={(value) => {
          actions.update("clientProducts", p.id, { [key]: value });
          toast.success(`${p.name} configuration updated`);
        }}
      />
    ),
  }));
  const productColumns: Column<ClientProduct>[] = [
    { id: "name", header: "Product", sort: (p) => p.name, cell: (p) => p.name },
    ...switches,
  ];
  const featureColumns: Column<Feature>[] = [
    { id: "name", header: "Feature", sort: (f) => f.name, cell: (f) => f.name },
    ...EDITIONS.map((edition): Column<Feature> => ({
      id: edition,
      header: edition,
      csv: (f) => f.access[edition],
      cell: (f) => (
        <Switch
          aria-label={`${edition}: ${f.name}`}
          checked={f.access[edition]}
          onCheckedChange={(value) => {
            actions.update("features", f.id, { access: { ...f.access, [edition]: value } });
            toast.success(`${edition} access updated`);
          }}
        />
      ),
    })),
  ];
  const releaseColumns: Column<Release>[] = [
    { id: "version", header: "Version", sort: (r) => r.version, cell: (r) => r.version },
    { id: "channel", header: "Channel", cell: (r) => <StatusBadge value={r.channel} /> },
    { id: "status", header: "Status", cell: (r) => <StatusBadge value={r.status} /> },
    { id: "date", header: "Released", sort: (r) => r.releasedAt, cell: (r) => fmtDate(r.releasedAt) },
  ];
  const activeCount = (p: ClientProduct) =>
    devices.filter(
      (d) =>
        d.status === "active" &&
        d.platform === p.platform &&
        (p.kind === "launcher" || users.some((u) => u.id === d.userId && u.edition === p.minEdition)),
    ).length;
  return (
    <div className="space-y-6">
      <PageHeader
        title="Client & launcher"
        sub="Manage VYLO editions, Windows and Android distribution, and membership entitlements."
        actions={
          <button className={btnPrimary} onClick={create}>
            Create product
          </button>
        }
      />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {clientProducts.map((p) => (
          <Panel key={p.id} title={p.name} action={<StatusBadge value={p.availability} />}>
            <div className="space-y-4 p-5">
              <p className="text-xs text-muted-foreground">
                {p.kind} · {p.platform}
              </p>
              <p className="font-medium">{p.tagline}</p>
              <div className="flex flex-wrap gap-2">
                {p.mcVersions.map((v) => (
                  <span key={v} className="rounded-lg border border-border px-2 py-1 text-xs">
                    {v}
                  </span>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <EditionBadge edition={p.minEdition} />
                <span className="text-sm">v{p.latestVersion}</span>
              </div>
              <p className="text-xs text-muted-foreground">
                {activeCount(p)} active devices ·{" "}
                {p.kind === "launcher" ? "platform registrations" : "matched by platform and owner edition"}
              </p>
              <div className="flex flex-wrap gap-2">
                <button className={btnPrimary} onClick={() => configure(p)}>
                  Configure
                </button>
                <button className={btnSoft} onClick={() => toggle(p)}>
                  {p.availability === "disabled" ? "Enable" : "Disable"}
                </button>
                <button className={btnSoft} onClick={() => setViewId(p.id)}>
                  View releases
                </button>
              </div>
            </div>
          </Panel>
        ))}
      </div>
      <Tabs defaultValue="features">
        <TabsList className="h-auto flex-wrap">
          <TabsTrigger value="features">Feature access by membership</TabsTrigger>
          <TabsTrigger value="configuration">Product configuration</TabsTrigger>
        </TabsList>
        <TabsContent value="features">
          <DataTable rows={features} columns={featureColumns} search={(f) => f.name} exportName="membership-feature-access" />
        </TabsContent>
        <TabsContent value="configuration">
          <DataTable
            rows={clientProducts}
            columns={productColumns}
            search={(p) => p.name}
            exportName="product-configuration"
            rowActions={[
              { label: "Configure", onSelect: configure },
              { label: "View releases", onSelect: (p) => setViewId(p.id) },
            ]}
          />
        </TabsContent>
      </Tabs>
      {editing && (
        <FormModal
          open
          wide
          onOpenChange={(o) => {
            if (!o) setEditing(null);
          }}
          title={editing.id ? "Configure product" : "Create product"}
          fields={fields}
          initial={editing.values}
          onSubmit={(v) => {
            if (clientProducts.some((p) => p.id !== editing.id && p.name.toLowerCase() === v.name.trim().toLowerCase()))
              return "A product with this name already exists";
            if (editing.id) actions.update("clientProducts", editing.id, v);
            else actions.create("clientProducts", { ...v, id: newId("PRD") });
            toast.success("Product saved");
            setEditing(null);
           return undefined; }}
        />
      )}
      <DetailSheet
        open={!!view}
        onOpenChange={(o) => {
          if (!o) setViewId(null);
        }}
        title={view?.name ?? "Product"}
        actions={
          view && (
            <button className={btnSoft} onClick={() => configure(view)}>
              Configure
            </button>
          )
        }
        tabs={
          view
            ? [
                {
                  value: "overview",
                  label: "Overview",
                  content: (
                    <KeyValues
                      items={[
                        { label: "Description", value: view.description },
                        { label: "Kind", value: view.kind },
                        { label: "Platform", value: view.platform },
                        { label: "Availability", value: <StatusBadge value={view.availability} /> },
                        { label: "Latest version", value: view.latestVersion },
                        { label: "Minimum edition", value: <EditionBadge edition={view.minEdition} /> },
                        { label: "Minecraft", value: view.mcVersions.join(", ") },
                        { label: "Active devices (estimated)", value: activeCount(view) },
                      ]}
                    />
                  ),
                },
                {
                  value: "releases",
                  label: "Releases",
                  content: (
                    <DataTable
                      rows={releases.filter((r) => r.productId === view.id)}
                      columns={releaseColumns}
                      search={(r) => r.version}
                      exportName="product-releases"
                      initialSort={{ id: "date", desc: true }}
                    />
                  ),
                },
                {
                  value: "configuration",
                  label: "Configuration",
                  content: (
                    <div className="space-y-5">
                      <DataTable rows={[view]} columns={productColumns} exportName="product-settings" />
                      <KeyValues
                        items={[
                          { label: "Maximum devices", value: view.maxDevices },
                          { label: "Tagline", value: view.tagline },
                        ]}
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
