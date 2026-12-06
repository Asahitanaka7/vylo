import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { PageHeader, Panel, StatusBadge, btnPrimary, btnSoft } from "@/components/admin/ui";
import {
  DataTable,
  FormModal,
  DetailSheet,
  KeyValues,
  MiniStat,
  StatStrip,
  BarsChart,
  TrendChart,
  opts,
  useConfirm,
  useRecordIntent,
  type Column,
  type FieldDef,
} from "@/components/admin/kit";
import { useDB, useActions, newId } from "@/lib/vlyo/store";
import { type Release } from "@/lib/vlyo/types";
import { fmtDate, fmtDateTime, num } from "@/lib/vlyo/format";
import { adminHead } from "@/lib/admin-meta";
export const Route = createFileRoute("/admin/releases")({
  head: () => adminHead("Releases", "Publish VYLO client and launcher builds, verify installer checksums and track downloads."),
  component: Page,
});
type Values = Omit<Release, "id" | "downloads" | "releasedAt">;
const mc = ["1.8.9", "1.12.2", "1.16.5", "1.20.1", "1.21.3", "1.21.4"];
const blank: Values = {
  productId: "",
  version: "",
  platform: "Windows",
  channel: "stable",
  status: "draft",
  notes: "",
  fileName: "",
  sizeMB: 0,
  sha256: "",
  mcVersions: ["1.21.3"],
};
function Page() {
  const { releases, clientProducts, dailyMetrics } = useDB();
  const actions = useActions();
  const confirm = useConfirm();
  const [editing, setEditing] = useState<{ id: string | null; values: Values } | null>(null);
  const [viewId, setViewId] = useState<string | null>(null);
  const [hashing, setHashing] = useState(false);
  const hashJob = useRef(0);
  const view = releases.find((r) => r.id === viewId);
  const productName = (id: string) => clientProducts.find((p) => p.id === id)?.name ?? id;
  const create = () => {
    hashJob.current++;
    setHashing(false);
    const p = clientProducts[0];
    setEditing({ id: null, values: { ...blank, productId: p?.id ?? "", platform: p?.platform ?? "Windows" } });
  };
  const edit = (r: Release) => {
    hashJob.current++;
    setHashing(false);
    setEditing({ id: r.id, values: { ...r } });
  };
  const close = () => {
    hashJob.current++;
    setHashing(false);
    setEditing(null);
  };
  useRecordIntent("releases", { onOpen: setViewId, onCreate: create });
  const fields: FieldDef<Values>[] = [
    {
      name: "productId",
      label: "Product",
      type: "select",
      required: true,
      options: clientProducts.map((p) => ({ value: p.id, label: p.name })),
    },
    {
      name: "version",
      label: "Version",
      required: true,
      validate: (v) =>
        /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(String(v)) ? null : "Use a version such as 2.5.0-beta.2",
    },
    { name: "platform", label: "Platform", type: "select", options: opts(["Windows", "Android"]), required: true },
    { name: "channel", label: "Channel", type: "select", options: opts(["stable", "beta"]), required: true },
    { name: "status", label: "Status", type: "select", options: opts(["published", "draft", "archived"]), required: true },
    { name: "notes", label: "Release notes", type: "textarea", required: true },
    { name: "mcVersions", label: "Minecraft versions", type: "multiselect", options: opts(mc), required: true },
    { name: "fileName", label: "Installer file name", required: true },
    { name: "sizeMB", label: "Size (MB)", type: "number", min: 0.000001, required: true },
    {
      name: "sha256",
      label: "SHA-256",
      required: true,
      span: 2,
      validate: (v) => (/^[a-f0-9]{64}$/i.test(String(v)) ? null : "Enter exactly 64 hexadecimal characters"),
    },
  ];
  const syncLatest = (productId: string, rows: Release[]) => {
    const stable = rows
      .filter((r) => r.productId === productId && r.channel === "stable" && r.status === "published")
      .sort((a, b) => b.releasedAt.localeCompare(a.releasedAt))[0];
    actions.update("clientProducts", productId, { latestVersion: stable?.version ?? "" });
  };
  const change = (r: Release, patch: Partial<Release>, title: string) =>
    confirm({
      title: `${title} ${r.version}?`,
      description: "This changes the build visible to VYLO members and may update the product's stable version.",
      destructive: patch.status === "archived",
      onConfirm: () => {
        const next = {
          ...r,
          ...patch,
          ...(patch.status === "published" && r.status !== "published" ? { releasedAt: new Date().toISOString() } : {}),
        };
        actions.update("releases", r.id, next);
        syncLatest(
          r.productId,
          releases.map((x) => (x.id === r.id ? next : x)),
        );
        toast.success(`Release ${title.toLowerCase()} complete`);
      },
    });
  const copy = async (r: Release) => {
    try {
      await navigator.clipboard.writeText(r.sha256);
      toast.success("Checksum copied");
    } catch {
      toast.error("Clipboard unavailable; select the checksum in Overview");
    }
  };
  const columns: Column<Release>[] = [
    {
      id: "product",
      header: "Product / version",
      sort: (r) => `${productName(r.productId)} ${r.version}`,
      cell: (r) => (
        <div className="min-w-48">
          <p className="font-medium">{productName(r.productId)}</p>
          <code className="text-xs text-muted-foreground">{r.version}</code>
        </div>
      ),
    },
    { id: "platform", header: "Platform", sort: (r) => r.platform, cell: (r) => r.platform },
    { id: "channel", header: "Channel", sort: (r) => r.channel, cell: (r) => <StatusBadge value={r.channel} /> },
    { id: "status", header: "Status", sort: (r) => r.status, cell: (r) => <StatusBadge value={r.status} /> },
    { id: "size", header: "File size", sort: (r) => r.sizeMB, cell: (r) => `${num(r.sizeMB)} MB` },
    { id: "downloads", header: "Downloads", sort: (r) => r.downloads, cell: (r) => num(r.downloads) },
    {
      id: "released",
      header: "Released",
      sort: (r) => r.releasedAt,
      cell: (r) => (r.status === "draft" ? "Not published" : fmtDate(r.releasedAt)),
    },
  ];
  const latestLauncher = releases
    .filter(
      (r) =>
        r.status === "published" && r.channel === "stable" && clientProducts.some((p) => p.id === r.productId && p.kind === "launcher"),
    )
    .sort((a, b) => b.releasedAt.localeCompare(a.releasedAt))[0];
  const save = (v: Values) => {
    if (hashing) return "Wait for the installer checksum to finish";
    const product = clientProducts.find((p) => p.id === v.productId);
    if (!product) return "Select an existing product";
    if (product.platform !== v.platform) return "The release platform must match the selected product";
    if (releases.some((r) => r.id !== editing?.id && r.productId === v.productId && r.version === v.version && r.platform === v.platform))
      return "This product version already exists";
    const commit = () => {
      const before = releases.find((r) => r.id === editing?.id);
      const id = editing?.id ?? newId("REL");
      const record: Release = {
        ...v,
        id,
        sha256: v.sha256.toLowerCase(),
        downloads: before?.downloads ?? 0,
        releasedAt:
          v.status === "published" && before?.status !== "published"
            ? new Date().toISOString()
            : (before?.releasedAt ?? new Date().toISOString()),
      };
      if (before) actions.update("releases", id, record);
      else actions.create("releases", record);
      const next = [...releases.filter((r) => r.id !== id), record];
      syncLatest(v.productId, next);
      if (before && before.productId !== v.productId) syncLatest(before.productId, next);
      toast.success("Release saved");
      close();
    };
    if (v.status === "published")
      confirm({
        title: "Save published release?",
        description: "Members can access this build. Stable releases update the product version.",
        onConfirm: commit,
      });
    else commit();
    return undefined;
  };
  return (
    <div className="space-y-6">
      <PageHeader
        title="Releases"
        sub="Ship verified Minecraft clients and launchers across Windows and Android."
        actions={
          <button className={btnPrimary} onClick={create}>
            Create release
          </button>
        }
      />
      <StatStrip>
        <MiniStat label="Published" value={releases.filter((r) => r.status === "published").length} />
        <MiniStat label="Beta builds" value={releases.filter((r) => r.channel === "beta").length} />
        <MiniStat label="Drafts" value={releases.filter((r) => r.status === "draft").length} />
        <MiniStat label="Total downloads" value={num(releases.reduce((n, r) => n + r.downloads, 0))} />
        <MiniStat label="Latest stable launcher" value={latestLauncher?.version ?? "None"} />
      </StatStrip>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Panel title="Downloads by product">
          <BarsChart
            data={clientProducts.map((p) => ({
              name: p.name,
              downloads: releases.filter((r) => r.productId === p.id).reduce((n, r) => n + r.downloads, 0),
            }))}
            x="name"
            series={[{ key: "downloads", label: "Downloads" }]}
          />
        </Panel>
        <Panel title="Launcher downloads · last 30 days">
          <TrendChart
            data={dailyMetrics.slice(-30)}
            x="date"
            series={[
              { key: "downloadsWindows", label: "Windows" },
              { key: "downloadsAndroid", label: "Android" },
            ]}
          />
        </Panel>
      </div>
      <DataTable
        rows={releases}
        columns={columns}
        search={(r) => `${productName(r.productId)} ${r.version} ${r.fileName}`}
        exportName="vylo-releases"
        onRowClick={(r) => setViewId(r.id)}
        initialSort={{ id: "released", desc: true }}
        tabs={[
          { value: "all", label: "All", filter: () => true },
          ...["Windows", "Android"].map((p) => ({ value: p, label: p, filter: (r: Release) => r.platform === p })),
          ...["stable", "beta"].map((c) => ({
            value: c,
            label: c === "stable" ? "Stable" : "Beta",
            filter: (r: Release) => r.channel === c,
          })),
          { value: "draft", label: "Drafts", filter: (r) => r.status === "draft" },
          { value: "archived", label: "Archived", filter: (r) => r.status === "archived" },
        ]}
        filters={[
          {
            id: "product",
            label: "Product",
            options: clientProducts.map((p) => ({ value: p.id, label: p.name })),
            get: (r) => r.productId,
          },
          { id: "channel", label: "Channel", options: opts(["stable", "beta"]), get: (r) => r.channel },
          { id: "status", label: "Status", options: opts(["published", "draft", "archived"]), get: (r) => r.status },
        ]}
        rowActions={[
          { label: "View", onSelect: (r) => setViewId(r.id) },
          { label: "Edit", onSelect: edit },
          { label: "Publish", hidden: (r) => r.status === "published", onSelect: (r) => change(r, { status: "published" }, "Publish") },
          { label: "Unpublish", hidden: (r) => r.status !== "published", onSelect: (r) => change(r, { status: "draft" }, "Unpublish") },
          {
            label: "Promote to stable",
            hidden: (r) => r.channel !== "beta",
            onSelect: (r) => change(r, { channel: "stable" }, "Promote to stable"),
          },
          { label: "Archive", hidden: (r) => r.status === "archived", onSelect: (r) => change(r, { status: "archived" }, "Archive") },
          {
            label: "Copy checksum",
            onSelect: (r) => {
              void copy(r);
            },
          },
          {
            label: "Delete",
            destructive: true,
            onSelect: (r) =>
              confirm({
                title: `Delete ${r.version}?`,
                description: "The release record and its download totals will be removed.",
                destructive: true,
                onConfirm: () => {
                  actions.remove("releases", r.id);
                  syncLatest(
                    r.productId,
                    releases.filter((x) => x.id !== r.id),
                  );
                  if (viewId === r.id) setViewId(null);
                  toast.success("Release deleted");
                },
              }),
          },
        ]}
      />
      {editing && (
        <FormModal
          open
          wide
          onOpenChange={(o) => {
            if (!o) close();
          }}
          title={editing.id ? "Edit release" : "Create release"}
          fields={fields}
          initial={editing.values}
          onSubmit={save}
        >
          {(_values, set) => (
            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="installer-file">
                Installer file · local verification only
              </label>
              <input
                id="installer-file"
                type="file"
                className="block w-full text-sm"
                disabled={hashing}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const job = ++hashJob.current;
                  setHashing(true);
                  try {
                    const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
                    if (job !== hashJob.current) return;
                    const sha256 = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
                    set({ fileName: file.name, sizeMB: file.size / (1024 * 1024), sha256 });
                    toast.success("Installer SHA-256 calculated locally");
                  } catch {
                    if (job === hashJob.current) toast.error("Unable to read or hash this installer");
                  } finally {
                    if (job === hashJob.current) setHashing(false);
                  }
                }}
              />
              <p className="text-xs text-muted-foreground" role="status">
                {hashing ? "Calculating SHA-256…" : "Nothing is uploaded. Selecting a file fills its name, exact size and real SHA-256."}
              </p>
            </div>
          )}
        </FormModal>
      )}
      <DetailSheet
        open={!!view}
        onOpenChange={(o) => {
          if (!o) setViewId(null);
        }}
        title={view ? `${productName(view.productId)} · ${view.version}` : "Release"}
        actions={
          view && (
            <button className={btnSoft} onClick={() => edit(view)}>
              Edit release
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
                        { label: "Platform", value: view.platform },
                        { label: "Channel", value: <StatusBadge value={view.channel} /> },
                        { label: "Status", value: <StatusBadge value={view.status} /> },
                        { label: "Released", value: view.status === "draft" ? "Not published" : fmtDateTime(view.releasedAt) },
                        { label: "Installer", value: view.fileName },
                        { label: "File size", value: `${view.sizeMB} MB` },
                        { label: "Minecraft", value: view.mcVersions.join(", ") },
                        { label: "Downloads", value: num(view.downloads) },
                        {
                          label: "SHA-256",
                          value: (
                            <div className="space-y-2">
                              <code className="break-all text-xs">{view.sha256}</code>
                              <button
                                className={btnSoft}
                                onClick={() => {
                                  void copy(view);
                                }}
                              >
                                Copy checksum
                              </button>
                            </div>
                          ),
                        },
                      ]}
                    />
                  ),
                },
                { value: "notes", label: "Release notes", content: <p className="whitespace-pre-wrap text-sm">{view.notes}</p> },
                {
                  value: "history",
                  label: "Version history",
                  content: (
                    <DataTable
                      rows={releases
                        .filter((r) => r.productId === view.productId && r.id !== view.id)
                        .sort((a, b) => b.releasedAt.localeCompare(a.releasedAt))}
                      columns={columns}
                      search={(r) => r.version}
                      exportName="release-history"
                      initialSort={{ id: "released", desc: true }}
                      onRowClick={(r) => setViewId(r.id)}
                    />
                  ),
                },
                {
                  value: "downloads",
                  label: "Download stats",
                  content: (
                    <div className="space-y-3">
                      <p className="text-xs text-muted-foreground">
                        Illustrative daily allocation of {num(view.downloads)} lifetime downloads, based on this
                        build.
                      </p>
                      <TrendChart
                        data={Array.from({ length: 30 }, (_, i) => {
                          const seed = Array.from(view.id).reduce((n, c) => n + c.charCodeAt(0), 0);
                          const weights = Array.from({ length: 30 }, (_, j) => 1 + ((seed + j * 7) % 13));
                          const total = weights.reduce((a, b) => a + b, 0);
                          const cumulative = weights.slice(0, i).reduce((a, b) => a + b, 0);
                          return {
                            day: `Day ${i + 1}`,
                            downloads:
                              Math.floor((view.downloads * (cumulative + (weights[i] ?? 0))) / total) -
                              Math.floor((view.downloads * cumulative) / total),
                          };
                        })}
                        x="day"
                        series={[{ key: "downloads", label: "Downloads" }]}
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
