import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { PageHeader, Panel, StatusBadge, btnPrimary, btnSoft } from "@/components/admin/ui";
import {
  DataTable,
  DetailSheet,
  FormModal,
  HueTile,
  EditionBadge,
  opts,
  useConfirm,
  useRecordIntent,
  type FieldDef,
  type Column,
} from "@/components/admin/kit";
import { useActions, useDB, newId } from "@/lib/vlyo/store";
import { EDITIONS, type Cosmetic } from "@/lib/vlyo/types";
import { inr, num } from "@/lib/vlyo/format";
import { adminHead } from "@/lib/admin-meta";
export const Route = createFileRoute("/admin/cosmetics")({
  head: () => adminHead("Cosmetics", "Curate capes, emotes and exclusive VLYO ELITE player identities."),
  component: Page,
});
const types = ["Cape", "Emote", "Badge", "Name colour", "Wings", "Aura"];
const rarities = ["common", "rare", "epic", "legendary", "elite"];
const availability = ["available", "limited", "retired", "coming_soon"];
const blank: Cosmetic = {
  id: "",
  name: "",
  type: "Cape",
  rarity: "common",
  minEdition: "Lite",
  availability: "available",
  featured: false,
  price: 0,
  owners: 0,
  hue: 280,
  description: "",
};
const fields: FieldDef<Cosmetic>[] = [
  { name: "name", label: "Name", required: true },
  { name: "type", label: "Type", type: "select", options: opts(types), required: true },
  { name: "rarity", label: "Rarity", type: "select", options: opts(rarities), required: true },
  { name: "minEdition", label: "Minimum edition", type: "select", options: opts(EDITIONS), required: true },
  { name: "availability", label: "Availability", type: "select", options: opts(availability), required: true },
  { name: "price", label: "Price (₹)", type: "number", min: 0, required: true },
  { name: "hue", label: "Preview colour", type: "color" },
  { name: "description", label: "Description", type: "textarea", required: true },
  { name: "featured", label: "Featured", type: "switch" },
];
function Page() {
  const db = useDB();
  const a = useActions();
  const confirm = useConfirm();
  const [edit, setEdit] = useState<Cosmetic | null>(null);
  const [viewId, setViewId] = useState<string | null>(null);
  const [grant, setGrant] = useState<Cosmetic | null>(null);
  const grantInitial = { userId: "" };
  const view = db.cosmetics.find((c) => c.id === viewId);
  useRecordIntent("cosmetics", { onOpen: setViewId, onCreate: () => setEdit(blank) });
  const patch = (c: Cosmetic, p: Partial<Cosmetic>) => {
    a.update("cosmetics", c.id, p);
    toast.success("Cosmetic updated");
  };
  const cols: Column<Cosmetic>[] = [
    {
      id: "name",
      header: "Preview / name",
      cell: (c) => (
        <div className="flex items-center gap-3">
          <HueTile hue={c.hue} label={c.name} />
          <span>{c.name}</span>
        </div>
      ),
      sort: (c) => c.name,
      csv: (c) => c.name,
    },
    { id: "type", header: "Type", cell: (c) => c.type },
    { id: "rarity", header: "Rarity", cell: (c) => <StatusBadge value={c.rarity} />, csv: (c) => c.rarity },
    { id: "edition", header: "Min edition", cell: (c) => <EditionBadge edition={c.minEdition} />, csv: (c) => c.minEdition },
    { id: "price", header: "Price", cell: (c) => (c.price ? inr(c.price) : "Included"), sort: (c) => c.price },
    { id: "owners", header: "Owners", cell: (c) => num(c.owners), sort: (c) => c.owners },
    { id: "availability", header: "Availability", cell: (c) => <StatusBadge value={c.availability} />, csv: (c) => c.availability },
    {
      id: "featured",
      header: "Featured",
      cell: (c) => <Switch aria-label={`Feature ${c.name}`} checked={c.featured} onCheckedChange={(v) => patch(c, { featured: v })} />,
      csv: (c) => c.featured,
    },
  ];
  return (
    <div className="space-y-6">
      <PageHeader
        title="Cosmetics"
        sub="Expression, recognition and the VLYO ELITE identity."
        actions={
          <button className={btnPrimary} onClick={() => setEdit(blank)}>
            Create cosmetic
          </button>
        }
      />
      <Panel title="Featured cosmetics">
        <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 xl:grid-cols-4">
          {db.cosmetics
            .filter((c) => c.featured)
            .map((c) => (
              <div key={c.id} className="flex items-center gap-3 rounded-xl border border-border p-3">
                <HueTile hue={c.hue} label={c.name} />
                <div className="flex-1">
                  <p className="text-sm font-medium">{c.name}</p>
                  <StatusBadge value={c.rarity} />
                </div>
                <Switch aria-label={`Feature ${c.name}`} checked={c.featured} onCheckedChange={(v) => patch(c, { featured: v })} />
              </div>
            ))}
          {!db.cosmetics.some((c) => c.featured) && (
            <p className="text-sm text-muted-foreground">Feature an item from the catalogue to showcase it here.</p>
          )}
        </div>
      </Panel>
      <DataTable
        title="Cosmetics catalogue"
        rows={db.cosmetics}
        columns={cols}
        search={(c) => `${c.name} ${c.description} ${c.type}`}
        exportName="vlyo-cosmetics"
        onRowClick={(c) => setViewId(c.id)}
        tabs={[
          { value: "all", label: "All", filter: () => true },
          ...["Capes", "Emotes", "Badges", "Name colours", "Wings & auras"].map((label, i) => ({
            value: label,
            label,
            filter: (c: Cosmetic) => (i === 4 ? ["Wings", "Aura"].includes(c.type) : c.type === types[i]),
          })),
        ]}
        filters={[
          { id: "rarity", label: "Rarity", options: opts(rarities), get: (c) => c.rarity },
          { id: "edition", label: "Minimum edition", options: opts(EDITIONS), get: (c) => c.minEdition },
          { id: "availability", label: "Availability", options: opts(availability), get: (c) => c.availability },
        ]}
        rowActions={[
          { label: "View", onSelect: (c) => setViewId(c.id) },
          { label: "Edit", onSelect: setEdit },
          { label: "Feature / unfeature", onSelect: (c) => patch(c, { featured: !c.featured }) },
          {
            label: "Retire / restore availability",
            onSelect: (c) =>
              confirm({
                title: c.availability === "retired" ? "Restore cosmetic?" : "Retire cosmetic?",
                description: "Existing owners retain their item. Catalogue availability will change.",
                onConfirm: () => patch(c, { availability: c.availability === "retired" ? "available" : "retired" }),
              }),
          },
          { label: "Grant to user", onSelect: setGrant },
          {
            label: "Delete",
            destructive: true,
            onSelect: (c) =>
              confirm({
                title: `Delete ${c.name}?`,
                description: "Remove this cosmetic from the catalogue.",
                destructive: true,
                onConfirm: () => {
                  a.remove("cosmetics", c.id);
                  toast.success("Cosmetic deleted");
                },
              }),
          },
        ]}
      />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Panel title="VLYO ELITE identity">
          <div className="space-y-5 p-5">
            <p className="text-2xl font-semibold text-brand-gradient">
              {db.users.find((u) => u.edition === "Private+")?.username ?? "VLYO Elite"}
            </p>
            <p className="text-sm text-muted-foreground">Private+ identity preview · animated name colours, exclusive badges and capes.</p>
            <div className="flex flex-wrap gap-3">
              {db.cosmetics
                .filter((c) => c.minEdition === "Private+" || c.rarity === "elite")
                .map((c) => (
                  <div key={c.id} className="flex items-center gap-2 rounded-xl border border-border p-2">
                    <HueTile hue={c.hue} label={c.name} />
                    <span className="text-xs">{c.name}</span>
                  </div>
                ))}
            </div>
          </div>
        </Panel>
        <Panel title="Player identity">
          <div className="space-y-4 p-5">
            {EDITIONS.map((e, i) => (
              <div key={e} className="flex flex-wrap items-center justify-between gap-2">
                <EditionBadge edition={e} />
                <span className="text-sm">
                  {db.cosmetics.filter((c) => c.minEdition === e).length} exclusive unlocks ·{" "}
                  {db.cosmetics.filter((c) => EDITIONS.indexOf(c.minEdition) <= i).length} total accessible
                </span>
              </div>
            ))}
          </div>
        </Panel>
      </div>
      {edit && (
        <FormModal
          open
          onOpenChange={(o) => {
            if (!o) setEdit(null);
          }}
          title={edit.id ? "Edit cosmetic" : "Create cosmetic"}
          fields={fields}
          initial={edit}
          onSubmit={(v) => {
            if (edit.id) a.update("cosmetics", edit.id, v);
            else a.create("cosmetics", { ...v, id: newId("COS") });
            setEdit(null);
            toast.success("Cosmetic saved");
          }}
        />
      )}
      {grant && (
        <FormModal
          open
          onOpenChange={(o) => {
            if (!o) setGrant(null);
          }}
          title={`Grant ${grant.name}`}
          initial={grantInitial}
          fields={[
            {
              name: "userId",
              label: "VLYO user",
              type: "select",
              required: true,
              options: db.users.map((u) => ({ value: u.id, label: `${u.name} · ${u.id}` })),
            },
          ]}
          onSubmit={(v) => {
            confirm({
              title: "Grant cosmetic?",
              description:
                "The owner count will increase and an audited grant will be recorded. This preview does not store player inventories.",
              onConfirm: () => {
                a.update("cosmetics", grant.id, (c) => ({ owners: c.owners + 1 }), { summary: `Granted ${grant.name} to ${v.userId}` });
                setGrant(null);
                toast.success("Cosmetic grant recorded");
              },
            });
          }}
        />
      )}
      <DetailSheet
        open={!!view}
        onOpenChange={(o) => {
          if (!o) setViewId(null);
        }}
        title={view?.name ?? "Cosmetic"}
      >
        {view && (
          <div className="space-y-4">
            <HueTile hue={view.hue} label={view.name} className="h-24 w-24" />
            <StatusBadge value={view.rarity} />
            <EditionBadge edition={view.minEdition} />
            <p>{view.description}</p>
            <p>{view.price ? inr(view.price) : "Included with membership"}</p>
            <button className={btnSoft} onClick={() => setEdit(view)}>
              Edit cosmetic
            </button>
          </div>
        )}
      </DetailSheet>
    </div>
  );
}
