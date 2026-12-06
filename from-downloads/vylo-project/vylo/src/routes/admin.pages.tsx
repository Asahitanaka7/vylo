import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader, StatusBadge, btnPrimary } from "@/components/admin/ui";
import {
  AdminCell,
  DataTable,
  DetailSheet,
  FormModal,
  KeyValues,
  opts,
  useConfirm,
  useRecordIntent,
  type Column,
  type FieldDef,
} from "@/components/admin/kit";
import { useActions, useDB, newId } from "@/lib/vlyo/store";
import type { SitePage } from "@/lib/vlyo/types";
import { fmtDate } from "@/lib/vlyo/format";
import { adminHead } from "@/lib/admin-meta";
export const Route = createFileRoute("/admin/pages")({
  head: () => adminHead("Pages", "Edit VYLO website content, publishing settings and search previews."),
  component: Page,
});
type Values = Pick<SitePage, "title" | "slug" | "description" | "content" | "visibility" | "status" | "seoTitle" | "seoDescription">;
const blank: Values = {
  title: "",
  slug: "/",
  description: "",
  content: "",
  visibility: "public",
  status: "draft",
  seoTitle: "",
  seoDescription: "",
};
const slugOf = (slug: string) => `/${slug.replace(/^\/+/, "")}`;
function Page() {
  const db = useDB();
  const actions = useActions();
  const confirm = useConfirm();
  const [editing, setEditing] = useState<{ id: string | null; values: Values } | null>(null);
  const [viewId, setViewId] = useState<string | null>(null);
  const view = db.sitePages.find((p) => p.id === viewId);
  const create = () => setEditing({ id: null, values: blank });
  useRecordIntent("pages", { onOpen: setViewId, onCreate: create });
  const edit = (p: SitePage) => setEditing({ id: p.id, values: { ...p, slug: slugOf(p.slug) } });
  const fields: FieldDef<Values>[] = [
    { name: "title", label: "Title", required: true },
    {
      name: "slug",
      label: "URL path",
      required: true,
      hint: "Start with /; lowercase letters, numbers, hyphens and slashes only.",
      validate: (v) =>
        /^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*)?$/.test(String(v))
          ? null
          : "Use a lowercase URL path starting with /",
    },
    { name: "description", label: "Description", type: "textarea", span: 2 },
    { name: "content", label: "Content", type: "textarea", rows: 10, span: 2, required: true },
    { name: "visibility", label: "Visibility", type: "select", options: opts(["public", "unlisted", "members"]) },
    { name: "status", label: "Status", type: "select", options: opts(["published", "draft"]) },
    {
      name: "seoTitle",
      label: "SEO title",
      hint: "Maximum 60 characters; defaults to the page title.",
      validate: (v) => (String(v).length <= 60 ? null : "SEO title must be 60 characters or fewer"),
      span: 2,
    },
    {
      name: "seoDescription",
      label: "SEO description",
      type: "textarea",
      hint: "Maximum 160 characters.",
      validate: (v) => (String(v).length <= 160 ? null : "SEO description must be 160 characters or fewer"),
      span: 2,
    },
  ];
  const columns: Column<SitePage>[] = [
    {
      id: "title",
      header: "Page",
      cell: (p) => (
        <div>
          <p className="font-medium">{p.title}</p>
          <p className="font-mono text-xs text-muted-foreground">{slugOf(p.slug)}</p>
        </div>
      ),
      sort: (p) => p.title,
      csv: (p) => `${p.title} (${slugOf(p.slug)})`,
    },
    { id: "visibility", header: "Visibility", cell: (p) => p.visibility, sort: (p) => p.visibility },
    { id: "status", header: "Status", cell: (p) => <StatusBadge value={p.status} />, sort: (p) => p.status },
    {
      id: "author",
      header: "Author",
      cell: (p) => <AdminCell adminId={p.authorId} />,
      csv: (p) => db.admins.find((a) => a.id === p.authorId)?.name ?? p.authorId,
    },
    { id: "updated", header: "Updated", cell: (p) => fmtDate(p.updatedAt), sort: (p) => p.updatedAt },
  ];
  const save = (v: Values) => {
    if (actions.getState().sitePages.some((p) => p.id !== editing?.id && slugOf(p.slug) === v.slug))
      return "This URL path is already in use";
    const commit = () => {
      if (editing?.id) actions.update("sitePages", editing.id, { ...v, updatedAt: new Date().toISOString() });
      else actions.create("sitePages", { ...v, id: newId("PAGE"), authorId: db.currentAdminId, updatedAt: new Date().toISOString() });
      setEditing(null);
      toast.success("Page saved");
    };
    if (v.status === "published")
      confirm({
        title: "Save and publish this page?",
        description: "Published content will be available to its selected audience in the preview store.",
        onConfirm: commit,
      });
    else commit();
    return undefined;
  };
  return (
    <>
      <PageHeader
        title="Pages"
        sub="Manage VYLO website content and search presentation."
        actions={
          <button className={btnPrimary} onClick={create}>
            Create page
          </button>
        }
      />
      <DataTable
        rows={db.sitePages}
        columns={columns}
        exportName="vylo-pages"
        search={(p) => `${p.title} ${p.slug} ${p.description} ${p.content}`}
        tabs={[
          { value: "all", label: "All", filter: () => true },
          { value: "published", label: "Published", filter: (p) => p.status === "published" },
          { value: "draft", label: "Drafts", filter: (p) => p.status === "draft" },
        ]}
        filters={[{ id: "visibility", label: "Visibility", options: opts(["public", "unlisted", "members"]), get: (p) => p.visibility }]}
        initialSort={{ id: "updated", desc: true }}
        onRowClick={(p) => setViewId(p.id)}
        rowActions={[
          { label: "View", onSelect: (p) => setViewId(p.id) },
          { label: "Edit", onSelect: edit },
          {
            label: "Publish",
            hidden: (p) => p.status === "published",
            onSelect: (p) =>
              confirm({
                title: `Publish ${p.title}?`,
                onConfirm: () => {
                  actions.update("sitePages", p.id, { status: "published", updatedAt: new Date().toISOString() }, { action: "publish" });
                  toast.success("Page published");
                },
              }),
          },
          {
            label: "Unpublish",
            hidden: (p) => p.status !== "published",
            onSelect: (p) =>
              confirm({
                title: `Unpublish ${p.title}?`,
                onConfirm: () => {
                  actions.update("sitePages", p.id, { status: "draft", updatedAt: new Date().toISOString() });
                  toast.success("Page moved to drafts");
                },
              }),
          },
          {
            label: "Duplicate",
            onSelect: (p) => {
              const base = `${slugOf(p.slug).replace(/\/$/, "")}-copy`;
              let slug = base;
              let n = 2;
              while (actions.getState().sitePages.some((x) => slugOf(x.slug) === slug)) slug = `${base}-${n++}`;
              actions.create("sitePages", {
                ...p,
                id: newId("PAGE"),
                title: `${p.title} (copy)`,
                slug,
                status: "draft",
                authorId: db.currentAdminId,
                updatedAt: new Date().toISOString(),
              });
              toast.success("Draft copy created");
            },
          },
          {
            label: "Copy URL",
            onSelect: (p) => {
              void navigator.clipboard
                .writeText(`https://vylo.gg${slugOf(p.slug)}`)
                .then(() => {
                  actions.log({
                    action: "update",
                    module: "pages",
                    recordId: p.id,
                    recordLabel: p.title,
                    summary: "Copied page URL",
                    before: "",
                    after: "",
                  });
                  toast.success("Page URL copied");
                })
                .catch(() => toast.error("Clipboard unavailable"));
            },
          },
          {
            label: "Delete",
            destructive: true,
            onSelect: (p) =>
              confirm({
                title: `Delete ${p.title}?`,
                destructive: true,
                onConfirm: () => {
                  actions.remove("sitePages", p.id);
                  toast.success("Page deleted");
                },
              }),
          },
        ]}
        empty={{ title: "No pages found", description: "Create a page or adjust the visibility filter." }}
      />
      <FormModal
        wide
        open={!!editing}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
        title={editing?.id ? "Edit page" : "Create page"}
        fields={fields}
        initial={editing?.values ?? blank}
        onSubmit={save}
      />
      <DetailSheet
        wide
        open={!!view}
        onOpenChange={(open) => {
          if (!open) setViewId(null);
        }}
        title={view?.title ?? "Page"}
        subtitle={view ? slugOf(view.slug) : ""}
        tabs={
          view
            ? [
                {
                  value: "content",
                  label: "Content",
                  content: (
                    <article className="space-y-4">
                      {view.content.split(/\n\s*\n|\n(?=#)/).map((line, i) =>
                        /^#{1,6}\s/.test(line) ? (
                          <h2 key={i} className="text-xl font-semibold">
                            {line.replace(/^#+\s*/, "")}
                          </h2>
                        ) : (
                          <p key={i} className="whitespace-pre-wrap text-sm leading-7 text-muted-foreground">
                            {line}
                          </p>
                        ),
                      )}
                    </article>
                  ),
                },
                {
                  value: "seo",
                  label: "SEO",
                  content: (
                    <div className="rounded-xl border border-border p-5">
                      <p className="text-xs text-muted-foreground">Google search preview</p>
                      <p className="mt-3 text-sm">https://vylo.gg{slugOf(view.slug)}</p>
                      <h3 className="mt-2 text-xl text-brand-4">{view.seoTitle || view.title}</h3>
                      <p className="mt-2 text-sm text-muted-foreground">{view.seoDescription || view.description}</p>
                      <p className="mt-5 text-xs text-muted-foreground">
                        Title: {(view.seoTitle || view.title).length}/60 · Description: {(view.seoDescription || view.description).length}
                        /160
                      </p>
                    </div>
                  ),
                },
                {
                  value: "settings",
                  label: "Settings",
                  content: (
                    <KeyValues
                      items={[
                        { label: "Visibility", value: view.visibility },
                        { label: "Status", value: view.status },
                        { label: "Author", value: <AdminCell adminId={view.authorId} /> },
                        { label: "Updated", value: fmtDate(view.updatedAt) },
                        { label: "URL", value: `https://vylo.gg${slugOf(view.slug)}` },
                        { label: "Description", value: view.description },
                      ]}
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
