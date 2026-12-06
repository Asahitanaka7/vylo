import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { PageHeader, Panel, StatusBadge, btnPrimary, btnSoft } from "@/components/admin/ui";
import {
  DataTable,
  FormModal,
  DetailSheet,
  KeyValues,
  EditionBadge,
  MiniStat,
  StatStrip,
  opts,
  useConfirm,
  useRecordIntent,
  type Column,
  type FieldDef,
} from "@/components/admin/kit";
import { useDB, useActions, newId } from "@/lib/vlyo/store";
import { EDITIONS, type Feature, type Edition } from "@/lib/vlyo/types";
import { adminHead } from "@/lib/admin-meta";

export const Route = createFileRoute("/admin/features")({
  head: () => adminHead("Features", "Manage VYLO feature rollout, edition entitlements and development milestones."),
  component: Page,
});
const statuses = ["available", "in_development", "planned", "coming_soon"] as const;
const categories = ["Performance", "HUD", "Visuals", "Creator tools", "Identity", "Social", "Gameplay", "Launcher"] as const;
type Values = Omit<Feature, "id" | "access"> & { access: Edition[] };
const blank: Values = { name: "", category: "Performance", description: "", status: "planned", eta: "", access: ["Lite"], enabled: false };
const fields: FieldDef<Values>[] = [
  { name: "name", label: "Feature name", required: true },
  { name: "category", label: "Category", type: "select", options: opts(categories), required: true },
  { name: "description", label: "Description", type: "textarea", required: true },
  { name: "status", label: "Status", type: "select", options: opts(statuses), required: true },
  { name: "eta", label: "ETA", hint: "A player-facing milestone, such as Q1 2027." },
  { name: "access", label: "Edition access", type: "multiselect", options: opts(EDITIONS) },
  { name: "enabled", label: "Enabled", type: "switch" },
];
function Page() {
  const { features } = useDB();
  const actions = useActions();
  const confirm = useConfirm();
  const [editing, setEditing] = useState<{ id: string | null; values: Values } | null>(null);
  const [viewId, setViewId] = useState<string | null>(null);
  const view = features.find((f) => f.id === viewId);
  const create = () => setEditing({ id: null, values: blank });
  useRecordIntent("features", { onOpen: setViewId, onCreate: create });
  const edit = (f: Feature) => setEditing({ id: f.id, values: { ...f, access: EDITIONS.filter((e) => f.access[e]) } });
  const update = (f: Feature, patch: Partial<Feature>) => {
    actions.update("features", f.id, patch);
    toast.success(`${f.name} updated`);
  };
  const bulk = (rows: Feature[], enabled: boolean) =>
    confirm({
      title: `${enabled ? "Enable" : "Disable"} ${rows.length} features?`,
      description: "This changes feature availability for entitled VYLO members.",
      onConfirm: () => {
        actions.updateMany(
          "features",
          rows.map((r) => r.id),
          { enabled },
        );
        toast.success("Feature availability updated");
      },
    });
  const remove = (rows: Feature[]) =>
    confirm({
      title: `Delete ${rows.length} features?`,
      description: "The feature definitions and their edition access rules will be removed.",
      destructive: true,
      onConfirm: () => {
        actions.removeMany(
          "features",
          rows.map((r) => r.id),
        );
        setViewId(null);
        toast.success("Features deleted");
      },
    });
  const columns: Column<Feature>[] = [
    {
      id: "name",
      header: "Feature",
      sort: (f) => f.name,
      cell: (f) => (
        <div className="min-w-56">
          <p className="font-medium">{f.name}</p>
          <p className="text-xs text-muted-foreground">{f.description}</p>
        </div>
      ),
    },
    { id: "category", header: "Category", sort: (f) => f.category, cell: (f) => f.category },
    ...EDITIONS.map((e): Column<Feature> => ({
      id: e,
      header: e,
      csv: (f) => f.access[e],
      cell: (f) => (
        <button
          type="button"
          className={btnSoft}
          aria-label={`${f.access[e] ? "Remove" : "Grant"} ${e} access to ${f.name}`}
          aria-pressed={f.access[e]}
          onClick={(event) => {
            event.stopPropagation();
            update(f, { access: { ...f.access, [e]: !f.access[e] } });
          }}
        >
          {f.access[e] ? "✓" : "×"}
        </button>
      ),
    })),
    { id: "status", header: "Status", sort: (f) => f.status, cell: (f) => <StatusBadge value={f.status} /> },
    { id: "eta", header: "ETA", sort: (f) => f.eta, cell: (f) => f.eta || "—" },
    {
      id: "enabled",
      header: "Enabled",
      csv: (f) => f.enabled,
      cell: (f) => (
        <span onClick={(e) => e.stopPropagation()}>
          <Switch aria-label={`Enable ${f.name}`} checked={f.enabled} onCheckedChange={(enabled) => update(f, { enabled })} />
        </span>
      ),
    },
  ];
  return (
    <div className="space-y-6">
      <PageHeader
        title="Features"
        sub="Roll out Minecraft performance, creator and identity tools by membership."
        actions={
          <button className={btnPrimary} onClick={create}>
            Create feature
          </button>
        }
      />
      <StatStrip>
        {statuses.map((s) => (
          <MiniStat key={s} label={s.replaceAll("_", " ")} value={features.filter((f) => f.status === s).length} />
        ))}
        <MiniStat label="Disabled" value={features.filter((f) => !f.enabled).length} />
      </StatStrip>
      <DataTable
        rows={features}
        columns={columns}
        search={(f) => `${f.name} ${f.description} ${f.category}`}
        exportName="vylo-features"
        onRowClick={(f) => setViewId(f.id)}
        tabs={[
          { value: "all", label: "All", filter: () => true },
          ...statuses.map((s) => ({
            value: s,
            label: s.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase()),
            filter: (f: Feature) => f.status === s,
          })),
          { value: "disabled", label: "Disabled", filter: (f) => !f.enabled },
        ]}
        filters={[{ id: "category", label: "Category", options: opts(categories), get: (f) => f.category }]}
        rowActions={[
          { label: "View", onSelect: (f) => setViewId(f.id) },
          { label: "Edit", onSelect: edit },
          { label: "Delete", destructive: true, onSelect: (f) => remove([f]) },
        ]}
        bulkActions={[
          { label: "Enable", onRun: (rows) => bulk(rows, true) },
          { label: "Disable", onRun: (rows) => bulk(rows, false) },
          { label: "Delete", destructive: true, onRun: remove },
        ]}
      />
      <Panel title="Edition comparison" sub="Enabled, available features that each membership can use today.">
        <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 xl:grid-cols-4">
          {EDITIONS.map((e) => (
            <div key={e} className="space-y-3 rounded-xl border border-border p-4">
              <EditionBadge edition={e} />
              <p className="text-2xl font-semibold">
                {features.filter((f) => f.enabled && f.status === "available" && f.access[e]).length} features
              </p>
            </div>
          ))}
        </div>
      </Panel>
      {editing && (
        <FormModal
          open
          onOpenChange={(o) => {
            if (!o) setEditing(null);
          }}
          title={editing.id ? "Edit feature" : "Create feature"}
          fields={fields}
          initial={editing.values}
          onSubmit={(v) => {
            if (features.some((f) => f.id !== editing.id && f.name.toLowerCase() === v.name.trim().toLowerCase()))
              return "A feature with that name already exists";
            const access: Feature["access"] = {
              Lite: v.access.includes("Lite"),
              Studio: v.access.includes("Studio"),
              Private: v.access.includes("Private"),
              "Private+": v.access.includes("Private+"),
            };
            const record = { ...v, name: v.name.trim(), access };
            if (editing.id) actions.update("features", editing.id, record);
            else actions.create("features", { ...record, id: newId("FEA") });
            toast.success(editing.id ? "Feature updated" : "Feature created");
            setEditing(null);
           return undefined; }}
        />
      )}
      <DetailSheet
        open={!!view}
        onOpenChange={(o) => {
          if (!o) setViewId(null);
        }}
        title={view?.name ?? "Feature"}
        actions={
          view && (
            <button className={btnSoft} onClick={() => edit(view)}>
              Edit feature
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
                        { label: "Category", value: view.category },
                        { label: "Status", value: <StatusBadge value={view.status} /> },
                        { label: "ETA", value: view.eta },
                        { label: "Enabled", value: view.enabled ? "Yes" : "No" },
                      ]}
                    />
                  ),
                },
                {
                  value: "access",
                  label: "Edition access",
                  content: (
                    <div className="space-y-4">
                      {EDITIONS.map((e) => (
                        <div key={e} className="flex items-center justify-between">
                          <EditionBadge edition={e} />
                          <Switch
                            aria-label={`${e} access`}
                            checked={view.access[e]}
                            onCheckedChange={(on) => update(view, { access: { ...view.access, [e]: on } })}
                          />
                        </div>
                      ))}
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
