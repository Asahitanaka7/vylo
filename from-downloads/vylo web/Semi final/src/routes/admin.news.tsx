import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { adminHead } from "@/lib/admin-meta";
import { newId, useActions, useDB } from "@/lib/vlyo/store";
import type { NewsPost } from "@/lib/vlyo/types";
import { fmtDateTime, num } from "@/lib/vlyo/format";
import {
  AdminCell,
  DataTable,
  DetailSheet,
  EmptyState,
  FormModal,
  HueTile,
  TrendChart,
  opts,
  useConfirm,
  useRecordIntent,
  type Column,
  type FieldDef,
} from "@/components/admin/kit";
import { PageHeader, StatusBadge, btnPrimary } from "@/components/admin/ui";
import { Switch } from "@/components/ui/switch";

export const Route = createFileRoute("/admin/news")({
  head: () => adminHead("News", "Publish VLYO announcements, updates and community stories."),
  component: NewsPage,
});

type ArticleForm = Omit<NewsPost, "id" | "authorId" | "views">;
const categories = ["Announcement", "Update", "Esports", "Community", "Store"] as const;
const blank: ArticleForm = {
  title: "",
  excerpt: "",
  body: "",
  category: "Announcement",
  image: "",
  hue: 280,
  status: "draft",
  featured: false,
  publishAt: "",
};
const fields: FieldDef<ArticleForm>[] = [
  { name: "title", label: "Title", required: true, span: 2 },
  { name: "category", label: "Category", type: "select", options: opts(categories), required: true },
  { name: "status", label: "Status", type: "select", options: opts(["draft", "scheduled", "published"]), required: true },
  { name: "excerpt", label: "Excerpt", type: "textarea", required: true, rows: 2 },
  { name: "body", label: "Article body", type: "textarea", required: true, rows: 10 },
  { name: "image", label: "Hero image", type: "image" },
  { name: "hue", label: "Fallback hue", type: "color" },
  {
    name: "publishAt",
    label: "Publish date",
    type: "datetime",
    validate: (value, values) => {
      if (values.status !== "scheduled") return null;
      const date = Date.parse(String(value));
      return !Number.isFinite(date) ? "Choose a scheduled publication date" : null;
    },
  },
  { name: "featured", label: "Featured announcement", type: "switch" },
];
const scheduleFields: FieldDef<{ publishAt: string }>[] = [{ name: "publishAt", label: "Publish at", type: "datetime", required: true }];

function hash(id: string) {
  return [...id].reduce((sum, character) => sum * 31 + character.charCodeAt(0), 7) >>> 0;
}

function dailyViews(post: NewsPost) {
  const weights = Array.from({ length: 14 }, (_, day) => 10 + ((hash(post.id) + day * 37) % 91));
  const total = weights.reduce((sum, value) => sum + value, 0);
  let previous = 0;
  return weights.map((_, index) => {
    const cumulative = Math.round((weights.slice(0, index + 1).reduce((sum, value) => sum + value, 0) / total) * post.views);
    const views = cumulative - previous;
    previous = cumulative;
    return { day: `Day ${index + 1}`, views };
  });
}

function NewsPage() {
  const db = useDB();
  const actions = useActions();
  const confirm = useConfirm();
  const [editing, setEditing] = useState<{ id: string | null; values: ArticleForm } | null>(null);
  const [viewId, setViewId] = useState<string | null>(null);
  const [scheduling, setScheduling] = useState<{ id: string; values: { publishAt: string } } | null>(null);
  const view = db.news.find((post) => post.id === viewId);
  const create = () => setEditing({ id: null, values: blank });
  const edit = (post: NewsPost) => setEditing({ id: post.id, values: { ...post } });

  useRecordIntent("news", { onOpen: setViewId, onCreate: create });

  const change = (post: NewsPost, patch: Partial<NewsPost>, label: string) =>
    confirm({
      title: `${label}?`,
      description: post.title,
      onConfirm: () => {
        actions.update("news", post.id, patch);
        toast.success(label);
      },
    });

  const remove = (posts: NewsPost[]) =>
    confirm({
      title: `Delete ${posts.length} article${posts.length === 1 ? "" : "s"}?`,
      description: "These articles will be removed from the sample data.",
      destructive: true,
      confirmLabel: "Delete",
      onConfirm: () => {
        actions.removeMany(
          "news",
          posts.map((post) => post.id),
        );
        if (posts.some((post) => post.id === viewId)) setViewId(null);
        toast.success("Articles deleted");
      },
    });

  const publish = (posts: NewsPost[]) =>
    confirm({
      title: `Publish ${posts.length} article${posts.length === 1 ? "" : "s"} now?`,
      description: "The selected articles will become publicly visible.",
      onConfirm: () => {
        actions.updateMany(
          "news",
          posts.map((post) => post.id),
          {
            status: "published",
            publishAt: new Date().toISOString(),
          },
        );
        toast.success("Articles published");
      },
    });

  const columns: Column<NewsPost>[] = [
    {
      id: "article",
      header: "Article",
      sort: (post) => post.title,
      csv: (post) => `${post.title} — ${post.excerpt}`,
      cell: (post) => (
        <div className="flex min-w-64 items-center gap-3">
          <HueTile hue={post.hue} image={post.image} label={post.title} />
          <div className="min-w-0">
            <p className="font-medium">{post.title}</p>
            <p className="max-w-sm truncate text-xs text-muted-foreground">{post.excerpt}</p>
          </div>
        </div>
      ),
    },
    { id: "category", header: "Category", sort: (post) => post.category, cell: (post) => <StatusBadge value={post.category} /> },
    {
      id: "author",
      header: "Author",
      csv: (post) => db.admins.find((admin) => admin.id === post.authorId)?.name ?? post.authorId,
      cell: (post) => <AdminCell adminId={post.authorId} />,
    },
    { id: "status", header: "Status", sort: (post) => post.status, cell: (post) => <StatusBadge value={post.status} /> },
    {
      id: "featured",
      header: "Featured",
      csv: (post) => post.featured,
      cell: (post) => (
        <div onClick={(event) => event.stopPropagation()}>
          <Switch
            aria-label={`Feature ${post.title}`}
            checked={post.featured}
            onCheckedChange={(featured) => change(post, { featured }, featured ? "Feature article" : "Unfeature article")}
          />
        </div>
      ),
    },
    {
      id: "publishAt",
      header: "Publish date",
      sort: (post) => post.publishAt,
      cell: (post) => (post.publishAt ? fmtDateTime(post.publishAt) : "Not set"),
    },
    { id: "views", header: "Views", sort: (post) => post.views, cell: (post) => num(post.views) },
  ];

  return (
    <div>
      <PageHeader
        title="News"
        sub="Announcements, release stories and updates from the VLYO ecosystem."
        actions={
          <button className={btnPrimary} onClick={create}>
            Create article
          </button>
        }
      />

      <section aria-label="Featured announcements" className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {db.news
          .filter((post) => post.featured)
          .map((post) => (
            <button
              key={post.id}
              className="overflow-hidden rounded-2xl border border-border bg-card-premium p-4 text-left"
              onClick={() => setViewId(post.id)}
            >
              <HueTile hue={post.hue} image={post.image} label={post.title} className="mb-4 h-36 w-full" />
              <div className="mb-2 flex flex-wrap gap-2">
                <StatusBadge value={post.category} />
                <StatusBadge value={post.status} />
              </div>
              <h2 className="font-semibold">{post.title}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{post.excerpt}</p>
            </button>
          ))}
      </section>

      <DataTable
        rows={db.news}
        columns={columns}
        search={(post) => `${post.title} ${post.excerpt} ${post.body} ${post.category}`}
        searchPlaceholder="Search articles…"
        exportName="vlyo-news"
        date={(post) => post.publishAt}
        filters={[{ id: "category", label: "Category", options: opts(categories), get: (post) => post.category }]}
        tabs={[
          { value: "all", label: "All", filter: () => true },
          { value: "published", label: "Published", filter: (post) => post.status === "published" },
          { value: "scheduled", label: "Scheduled", filter: (post) => post.status === "scheduled" },
          { value: "drafts", label: "Drafts", filter: (post) => post.status === "draft" },
          { value: "featured", label: "Featured", filter: (post) => post.featured },
        ]}
        onRowClick={(post) => setViewId(post.id)}
        rowActions={[
          { label: "View", onSelect: (post) => setViewId(post.id) },
          { label: "Edit", onSelect: edit },
          { label: "Publish now", onSelect: (post) => publish([post]), hidden: (post) => post.status === "published" },
          {
            label: "Unpublish to draft",
            onSelect: (post) => change(post, { status: "draft" }, "Unpublish article"),
            hidden: (post) => post.status === "draft",
          },
          { label: "Schedule", onSelect: (post) => setScheduling({ id: post.id, values: { publishAt: post.publishAt } }) },
          { label: "Feature", onSelect: (post) => change(post, { featured: true }, "Feature article"), hidden: (post) => post.featured },
          {
            label: "Unfeature",
            onSelect: (post) => change(post, { featured: false }, "Unfeature article"),
            hidden: (post) => !post.featured,
          },
          {
            label: "Duplicate",
            onSelect: (post) => {
              actions.create("news", {
                ...post,
                id: newId("NEWS"),
                title: `${post.title} (copy)`,
                status: "draft",
                featured: false,
                publishAt: "",
                views: 0,
                authorId: db.currentAdminId,
              });
              toast.success("Draft copy created");
            },
          },
          { label: "Delete", destructive: true, onSelect: (post) => remove([post]) },
        ]}
        bulkActions={[
          { label: "Publish", onRun: publish },
          { label: "Delete", destructive: true, onRun: remove },
        ]}
        empty={{ title: "No articles found", description: "Create a VLYO story or adjust your filters." }}
      />

      {editing && (
        <FormModal
          open
          onOpenChange={(open) => {
            if (!open) setEditing(null);
          }}
          title={editing.id ? "Edit article" : "Create article"}
          wide
          fields={fields}
          initial={editing.values}
          onSubmit={(values) => {
            if (values.status === "scheduled" && Date.parse(values.publishAt) <= Date.now()) {
              return "Scheduled publication must be in the future";
            }
            const patch = {
              ...values,
              title: values.title.trim(),
              publishAt: values.status === "published" && !values.publishAt ? new Date().toISOString() : values.publishAt,
            };
            const commit = () => {
              if (editing.id) actions.update("news", editing.id, patch);
              else
                actions.create("news", {
                  ...patch,
                  id: newId("NEWS"),
                  authorId: db.currentAdminId,
                  views: 0,
                });
              setEditing(null);
              toast.success("Article saved");
            };
            if (values.status !== "draft" || values.featured) {
              confirm({
                title: "Save public article changes?",
                description: "Publication and featured settings affect the public news feed.",
                onConfirm: commit,
              });
            } else commit();
           return undefined; }}
        />
      )}

      {scheduling && (
        <FormModal
          open
          title="Schedule article"
          fields={scheduleFields}
          initial={scheduling.values}
          onOpenChange={(open) => {
            if (!open) setScheduling(null);
          }}
          onSubmit={(values) => {
            if (!Number.isFinite(Date.parse(values.publishAt)) || Date.parse(values.publishAt) <= Date.now()) {
              return "Choose a future publication date";
            }
            confirm({
              title: "Schedule this article?",
              description: fmtDateTime(values.publishAt),
              onConfirm: () => {
                actions.update("news", scheduling.id, { status: "scheduled", publishAt: values.publishAt });
                setScheduling(null);
                toast.success("Article scheduled");
              },
            });
           return undefined; }}
        />
      )}

      <DetailSheet
        open={Boolean(view)}
        onOpenChange={(open) => {
          if (!open) setViewId(null);
        }}
        title={view?.title ?? "Article"}
        tabs={
          view
            ? [
                {
                  value: "preview",
                  label: "Article preview",
                  content: (
                    <article className="space-y-5">
                      <HueTile hue={view.hue} image={view.image} label={view.title} className="h-56 w-full" />
                      <h2 className="text-2xl font-semibold">{view.title}</h2>
                      <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                        <StatusBadge value={view.category} />
                        <StatusBadge value={view.status} />
                        <AdminCell adminId={view.authorId} />
                        <span>{view.publishAt ? fmtDateTime(view.publishAt) : "Unpublished"}</span>
                      </div>
                      <p className="text-lg text-muted-foreground">{view.excerpt}</p>
                      {view.body
                        .split(/\n\s*\n/)
                        .filter(Boolean)
                        .map((paragraph, index) => (
                          <p key={index} className="whitespace-pre-wrap text-sm leading-7">
                            {paragraph}
                          </p>
                        ))}
                    </article>
                  ),
                },
                {
                  value: "stats",
                  label: "Stats",
                  content: (
                    <div className="space-y-5">
                      <p className="text-3xl font-semibold">
                        {num(view.views)} <span className="text-sm text-muted-foreground">views</span>
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Illustrative 14-day sample views for this article.
                      </p>
                      <TrendChart data={dailyViews(view)} x="day" series={[{ key: "views", label: "Daily views" }]} />
                    </div>
                  ),
                },
              ]
            : []
        }
      >
        {!view && <EmptyState title="Article unavailable" />}
      </DetailSheet>
    </div>
  );
}
