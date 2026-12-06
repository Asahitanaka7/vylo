import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { adminHead } from "@/lib/admin-meta";
import { newId, useActions, useDB } from "@/lib/vlyo/store";
import type { ChangelogEntry, RoadmapItem, RoadmapStatus } from "@/lib/vlyo/types";
import { fmtDate } from "@/lib/vlyo/format";
import {
  DataTable,
  DetailSheet,
  EmptyState,
  FormModal,
  opts,
  useConfirm,
  useRecordIntent,
  type Column,
  type FieldDef,
} from "@/components/admin/kit";
import { PageHeader, StatusBadge, btnPrimary, btnSoft } from "@/components/admin/ui";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/admin/changelog")({
  head: () => adminHead("Changelog & roadmap", "Manage VYLO client releases, launcher updates and the product roadmap."),
  component: ChangelogPage,
});

type ReleaseForm = Omit<ChangelogEntry, "id">;
type RoadmapForm = Omit<RoadmapItem, "id" | "votes" | "order">;
const blankRelease: ReleaseForm = {
  product: "Client",
  platform: "Windows",
  version: "",
  title: "",
  features: [],
  fixes: [],
  releasedAt: "",
  published: false,
};
const statuses: RoadmapStatus[] = ["available", "in_development", "planned", "coming_soon"];
const labels: Record<RoadmapStatus, string> = {
  available: "Available",
  in_development: "In Development",
  planned: "Planned",
  coming_soon: "Coming Soon",
};
const blankRoadmap: RoadmapForm = { title: "", description: "", status: "planned", area: "Client", eta: "" };
const releaseFields: FieldDef<ReleaseForm>[] = [
  { name: "product", label: "Product", type: "select", required: true, options: opts(["Client", "Launcher"]) },
  { name: "platform", label: "Platform", type: "select", required: true, options: opts(["Windows", "Android"]) },
  { name: "version", label: "Version", required: true },
  { name: "title", label: "Title", required: true },
  { name: "features", label: "New features", type: "tags", hint: "Separate features with commas." },
  { name: "fixes", label: "Bug fixes", type: "tags", hint: "Separate fixes with commas." },
  { name: "releasedAt", label: "Release date", type: "date", required: true },
  { name: "published", label: "Published", type: "switch" },
];
const roadmapFields: FieldDef<RoadmapForm>[] = [
  { name: "title", label: "Title", required: true, span: 2 },
  { name: "description", label: "Description", type: "textarea", required: true },
  { name: "status", label: "Status", type: "select", required: true, options: opts(statuses, (status) => labels[status as RoadmapStatus]) },
  {
    name: "area",
    label: "Area",
    type: "select",
    required: true,
    options: opts(["Client", "Launcher", "Android", "Esports", "Social", "Store"]),
  },
  { name: "eta", label: "ETA", hint: "For example: Q2 2026 or Released." },
];

function ChangelogPage() {
  const db = useDB();
  const actions = useActions();
  const confirm = useConfirm();
  const [tab, setTab] = useState("changelog");
  const [release, setRelease] = useState<{ id: string | null; values: ReleaseForm } | null>(null);
  const [roadmap, setRoadmap] = useState<{ id: string | null; values: RoadmapForm } | null>(null);
  const [viewId, setViewId] = useState<string | null>(null);
  const view = db.changelog.find((entry) => entry.id === viewId);
  const roadmapView = db.roadmap.find((item) => item.id === viewId);
  const create = () => setRelease({ id: null, values: blankRelease });

  useRecordIntent("changelog", {
    onCreate: () => {
      setTab("changelog");
      create();
    },
    onOpen: (id) => {
      setTab(db.roadmap.some((item) => item.id === id) ? "roadmap" : "changelog");
      setViewId(id);
    },
  });

  const publish = (entry: ChangelogEntry, published: boolean) =>
    confirm({
      title: published ? "Publish release?" : "Unpublish release?",
      description: entry.title,
      onConfirm: () => {
        actions.update("changelog", entry.id, { published });
        toast.success(published ? "Release published" : "Release unpublished");
      },
    });

  const removeRelease = (entry: ChangelogEntry) =>
    confirm({
      title: "Delete release?",
      description: entry.title,
      destructive: true,
      onConfirm: () => {
        actions.remove("changelog", entry.id);
        if (viewId === entry.id) setViewId(null);
        toast.success("Release deleted");
      },
    });

  const removeRoadmap = (item: RoadmapItem) =>
    confirm({
      title: "Delete roadmap item?",
      description: item.title,
      destructive: true,
      onConfirm: () => {
        actions.remove("roadmap", item.id);
        if (viewId === item.id) setViewId(null);
        toast.success("Roadmap item deleted");
      },
    });

  const ordered = (status: RoadmapStatus) =>
    db.roadmap.filter((item) => item.status === status).sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));

  const moveColumn = (item: RoadmapItem, direction: number) => {
    const status = statuses[statuses.indexOf(item.status) + direction];
    if (!status) return;
    confirm({
      title: `Move to ${labels[status]}?`,
      description: item.title,
      onConfirm: () => {
        const order = Math.max(-1, ...ordered(status).map((row) => row.order)) + 1;
        actions.update("roadmap", item.id, { status, order });
        toast.success(`Moved to ${labels[status]}`);
      },
    });
  };

  const moveOrder = (item: RoadmapItem, direction: number) => {
    const list = ordered(item.status);
    const index = list.findIndex((row) => row.id === item.id);
    const other = list[index + direction];
    if (!other) return;
    const swapped = [...list];
    swapped[index] = other;
    swapped[index + direction] = item;
    const positions = new Map(swapped.map((row, order) => [row.id, order]));
    actions.replace(
      "roadmap",
      db.roadmap.map((row) => (row.status === item.status ? { ...row, order: positions.get(row.id) ?? row.order } : row)),
    );
    toast.success("Roadmap order updated");
  };

  const columns: Column<ChangelogEntry>[] = [
    {
      id: "version",
      header: "Version",
      sort: (entry) => entry.version,
      cell: (entry) => <span className="font-mono">{entry.version}</span>,
    },
    { id: "title", header: "Title", sort: (entry) => entry.title, cell: (entry) => <span className="font-medium">{entry.title}</span> },
    { id: "product", header: "Product", sort: (entry) => entry.product, cell: (entry) => <StatusBadge value={entry.product} /> },
    { id: "platform", header: "Platform", sort: (entry) => entry.platform, cell: (entry) => entry.platform },
    { id: "features", header: "New features", sort: (entry) => entry.features.length, cell: (entry) => entry.features.length },
    { id: "fixes", header: "Bug fixes", sort: (entry) => entry.fixes.length, cell: (entry) => entry.fixes.length },
    { id: "released", header: "Released", sort: (entry) => entry.releasedAt, cell: (entry) => fmtDate(entry.releasedAt) },
    {
      id: "published",
      header: "Published",
      csv: (entry) => entry.published,
      cell: (entry) => (
        <div onClick={(event) => event.stopPropagation()}>
          <Switch aria-label={`Publish ${entry.version}`} checked={entry.published} onCheckedChange={(value) => publish(entry, value)} />
        </div>
      ),
    },
  ];

  const releaseList = (title: string, items: string[]) => (
    <section className="space-y-3">
      <h3 className="font-semibold">{title}</h3>
      {items.length ? (
        <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
          {items.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">None in this release.</p>
      )}
    </section>
  );

  return (
    <div>
      <PageHeader title="Changelog & roadmap" sub="Ship clear release notes and keep the VYLO community informed." />
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="mb-5">
          <TabsTrigger value="changelog">Changelog</TabsTrigger>
          <TabsTrigger value="roadmap">Roadmap</TabsTrigger>
        </TabsList>
        <TabsContent value="changelog">
          <div className="mb-4 flex flex-wrap justify-end gap-2">
            <button className={btnPrimary} onClick={create}>
              Create release
            </button>
          </div>
          <DataTable
            rows={db.changelog}
            columns={columns}
            search={(entry) => `${entry.version} ${entry.title} ${entry.product} ${entry.features.join(" ")} ${entry.fixes.join(" ")}`}
            exportName="vylo-changelog"
            date={(entry) => entry.releasedAt}
            tabs={[
              { value: "all", label: "All", filter: () => true },
              { value: "client", label: "Client", filter: (entry) => entry.product === "Client" },
              { value: "launcher", label: "Launcher", filter: (entry) => entry.product === "Launcher" },
            ]}
            onRowClick={(entry) => setViewId(entry.id)}
            rowActions={[
              { label: "View", onSelect: (entry) => setViewId(entry.id) },
              { label: "Edit", onSelect: (entry) => setRelease({ id: entry.id, values: { ...entry } }) },
              { label: "Delete", destructive: true, onSelect: removeRelease },
            ]}
            empty={{ title: "No releases found", description: "Create release notes for the next VYLO update." }}
          />
        </TabsContent>
        <TabsContent value="roadmap">
          <div className="mb-4 flex flex-wrap justify-end gap-2">
            <button className={btnPrimary} onClick={() => setRoadmap({ id: null, values: blankRoadmap })}>
              Add roadmap item
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {statuses.map((status) => {
              const items = ordered(status);
              return (
                <section key={status} className="min-w-0 rounded-2xl border border-border bg-card-premium p-4">
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <h2 className="font-semibold">{labels[status]}</h2>
                    <span className="text-xs text-muted-foreground">{items.length}</span>
                  </div>
                  <div className="space-y-3">
                    {!items.length && <EmptyState title="No items" description="Add an item or move one into this column." />}
                    {items.map((item, index) => (
                      <article key={item.id} className="rounded-xl border border-border bg-surface p-3">
                        <button className="text-left font-medium" onClick={() => setViewId(item.id)}>
                          {item.title}
                        </button>
                        <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{item.description}</p>
                        <div className="my-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <StatusBadge value={item.area} />
                          <span>{item.eta || "ETA not set"}</span>
                          <span>{item.votes} votes</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            className={btnSoft}
                            disabled={status === statuses[0]}
                            onClick={() => moveColumn(item, -1)}
                            aria-label={`Move ${item.title} left`}
                          >
                            ←
                          </button>
                          <button
                            className={btnSoft}
                            disabled={status === statuses[statuses.length - 1]}
                            onClick={() => moveColumn(item, 1)}
                            aria-label={`Move ${item.title} right`}
                          >
                            →
                          </button>
                          <button
                            className={btnSoft}
                            disabled={index === 0}
                            onClick={() => moveOrder(item, -1)}
                            aria-label={`Move ${item.title} up`}
                          >
                            ↑
                          </button>
                          <button
                            className={btnSoft}
                            disabled={index === items.length - 1}
                            onClick={() => moveOrder(item, 1)}
                            aria-label={`Move ${item.title} down`}
                          >
                            ↓
                          </button>
                          <button className={btnSoft} onClick={() => setRoadmap({ id: item.id, values: { ...item } })}>
                            Edit
                          </button>
                          <button className={btnSoft} onClick={() => removeRoadmap(item)}>
                            Delete
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>

      {release && (
        <FormModal
          open
          title={release.id ? "Edit release" : "Create release"}
          fields={releaseFields}
          initial={release.values}
          onOpenChange={(open) => {
            if (!open) setRelease(null);
          }}
          onSubmit={(values) => {
            if (
              db.changelog.some(
                (entry) =>
                  entry.id !== release.id &&
                  entry.product === values.product &&
                  entry.platform === values.platform &&
                  entry.version === values.version.trim(),
              )
            ) {
              return "This product and platform already have that version";
            }
            const commit = () => {
              const patch = { ...values, version: values.version.trim(), title: values.title.trim() };
              if (release.id) actions.update("changelog", release.id, patch);
              else actions.create("changelog", { ...patch, id: newId("CL") });
              setRelease(null);
              toast.success("Release saved");
            };
            const original = db.changelog.find((entry) => entry.id === release.id);
            if (values.published || original?.published) {
              confirm({ title: "Save public release changes?", onConfirm: commit });
            } else commit();
           return undefined; }}
        />
      )}

      {roadmap && (
        <FormModal
          open
          title={roadmap.id ? "Edit roadmap item" : "Add roadmap item"}
          fields={roadmapFields}
          initial={roadmap.values}
          onOpenChange={(open) => {
            if (!open) setRoadmap(null);
          }}
          onSubmit={(values) => {
            confirm({
              title: "Save roadmap changes?",
              description: "This updates the community product roadmap.",
              onConfirm: () => {
                const original = db.roadmap.find((item) => item.id === roadmap.id);
                const order =
                  original?.status === values.status
                    ? original.order
                    : Math.max(-1, ...ordered(values.status).map((item) => item.order)) + 1;
                if (roadmap.id) actions.update("roadmap", roadmap.id, { ...values, order });
                else actions.create("roadmap", { ...values, id: newId("RM"), order, votes: 0 });
                setRoadmap(null);
                toast.success("Roadmap item saved");
              },
            });
          }}
        />
      )}

      <DetailSheet
        open={Boolean(view || roadmapView)}
        onOpenChange={(open) => {
          if (!open) setViewId(null);
        }}
        title={view?.title ?? roadmapView?.title ?? "Release"}
        subtitle={view ? `${view.product} · ${view.platform} · ${view.version} · ${fmtDate(view.releasedAt)}` : roadmapView?.eta}
      >
        {view && (
          <div className="space-y-7">
            {releaseList("New features", view.features)}
            {releaseList("Bug fixes", view.fixes)}
          </div>
        )}
        {roadmapView && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <StatusBadge value={roadmapView.status} />
              <StatusBadge value={roadmapView.area} />
            </div>
            <p className="whitespace-pre-wrap text-sm leading-7">{roadmapView.description}</p>
            <p className="text-sm text-muted-foreground">{roadmapView.votes} community votes</p>
          </div>
        )}
      </DetailSheet>
    </div>
  );
}
