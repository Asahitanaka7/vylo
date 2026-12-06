import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { adminHead } from "@/lib/admin-meta";
import { newId, useActions, useDB } from "@/lib/vlyo/store";
import type { Faq } from "@/lib/vlyo/types";
import {
  DetailSheet,
  EmptyState,
  FormModal,
  MiniStat,
  StatStrip,
  opts,
  useConfirm,
  useRecordIntent,
  type FieldDef,
} from "@/components/admin/kit";
import { PageHeader, Panel, Segmented, StatusBadge, btnPrimary, btnSoft, inputCls } from "@/components/admin/ui";
import { Switch } from "@/components/ui/switch";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

export const Route = createFileRoute("/admin/faq")({
  head: () => adminHead("FAQ", "Organize and publish answers for VYLO players, members and launcher users."),
  component: FaqPage,
});

type FaqForm = Omit<Faq, "id" | "order">;
const categories = ["General", "Launcher", "Memberships", "Account", "Servers", "Esports"] as const;
type CategoryFilter = "All" | Faq["category"];
const blank: FaqForm = { question: "", answer: "", category: "General", published: false };
const fields: FieldDef<FaqForm>[] = [
  { name: "question", label: "Question", required: true, span: 2 },
  { name: "answer", label: "Answer", type: "textarea", required: true, rows: 7 },
  { name: "category", label: "Category", type: "select", required: true, options: opts(categories) },
  { name: "published", label: "Published", type: "switch" },
];
const filterOptions: { value: CategoryFilter; label: string }[] = ["All" as const, ...categories].map((value) => ({ value, label: value }));

function FaqPage() {
  const db = useDB();
  const actions = useActions();
  const confirm = useConfirm();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("All");
  const [editing, setEditing] = useState<{ id: string | null; values: FaqForm } | null>(null);
  const [viewId, setViewId] = useState<string | null>(null);
  const view = db.faqs.find((faq) => faq.id === viewId);
  const create = () => setEditing({ id: null, values: blank });

  useRecordIntent("faq", { onCreate: create, onOpen: setViewId });

  const ordered = (group: Faq["category"]) =>
    db.faqs.filter((faq) => faq.category === group).sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));

  const move = (faq: Faq, direction: number) => {
    const list = ordered(faq.category);
    const index = list.findIndex((row) => row.id === faq.id);
    const other = list[index + direction];
    if (!other) return;
    const swapped = [...list];
    swapped[index] = other;
    swapped[index + direction] = faq;
    const positions = new Map(swapped.map((row, order) => [row.id, order]));
    actions.replace(
      "faqs",
      db.faqs.map((row) => (row.category === faq.category ? { ...row, order: positions.get(row.id) ?? row.order } : row)),
    );
    toast.success("Question order updated");
  };

  const publish = (faq: Faq, published: boolean) =>
    confirm({
      title: published ? "Publish this answer?" : "Move this answer to drafts?",
      description: faq.question,
      onConfirm: () => {
        actions.update("faqs", faq.id, { published });
        toast.success(published ? "Answer published" : "Answer unpublished");
      },
    });

  const remove = (faq: Faq) =>
    confirm({
      title: "Delete question?",
      description: faq.question,
      destructive: true,
      onConfirm: () => {
        actions.remove("faqs", faq.id);
        if (viewId === faq.id) setViewId(null);
        toast.success("Question deleted");
      },
    });

  const needle = query.trim().toLowerCase();
  const visible = db.faqs.filter(
    (faq) =>
      (category === "All" || faq.category === category) &&
      (!needle || `${faq.question} ${faq.answer} ${faq.category}`.toLowerCase().includes(needle)),
  );
  const published = db.faqs.filter((faq) => faq.published);

  return (
    <div>
      <PageHeader
        title="FAQ"
        sub="Clear, useful answers for the VYLO community."
        actions={
          <button className={btnPrimary} onClick={create}>
            Create question
          </button>
        }
      />
      <StatStrip>
        <MiniStat label="Questions" value={db.faqs.length} />
        <MiniStat label="Published" value={published.length} tone="good" />
        <MiniStat label="Drafts" value={db.faqs.length - published.length} />
        <MiniStat label="Categories" value={new Set(db.faqs.map((faq) => faq.category)).size} />
      </StatStrip>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Panel title="Question manager" sub="Order is maintained independently within each category.">
          <div className="space-y-4">
            <label className="block">
              <span className="sr-only">Search FAQs</span>
              <input
                className={inputCls}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search questions and answers…"
              />
            </label>
            <div className="relative overflow-x-auto pb-2">
              <Segmented<CategoryFilter> options={filterOptions} value={category} onChange={setCategory} />
            </div>
            {!visible.length && <EmptyState title="No matching questions" description="Adjust the search or create a new question." />}
            {categories.map((group) => {
              const full = ordered(group);
              const items = full.filter((faq) => visible.some((row) => row.id === faq.id));
              if (!items.length) return null;
              return (
                <section key={group}>
                  <h2 className="mb-3 text-sm font-semibold">{group}</h2>
                  <Accordion type="multiple" className="rounded-xl border border-border px-4">
                    {items.map((faq) => {
                      const index = full.findIndex((row) => row.id === faq.id);
                      return (
                        <AccordionItem key={faq.id} value={faq.id}>
                          <AccordionTrigger className="text-left">{faq.question}</AccordionTrigger>
                          <AccordionContent>
                            <p className="mb-4 whitespace-pre-wrap text-sm leading-7 text-muted-foreground">{faq.answer}</p>
                            <div className="flex flex-wrap items-center gap-2">
                              <label className="mr-2 flex items-center gap-2 text-xs">
                                <Switch
                                  aria-label={`Publish ${faq.question}`}
                                  checked={faq.published}
                                  onCheckedChange={(value) => publish(faq, value)}
                                />
                                Published
                              </label>
                              <button
                                className={btnSoft}
                                disabled={index === 0}
                                onClick={() => move(faq, -1)}
                                aria-label={`Move ${faq.question} up`}
                              >
                                Move up
                              </button>
                              <button
                                className={btnSoft}
                                disabled={index === full.length - 1}
                                onClick={() => move(faq, 1)}
                                aria-label={`Move ${faq.question} down`}
                              >
                                Move down
                              </button>
                              <button className={btnSoft} onClick={() => setEditing({ id: faq.id, values: { ...faq } })}>
                                Edit
                              </button>
                              <button className={btnSoft} onClick={() => remove(faq)}>
                                Delete
                              </button>
                            </div>
                          </AccordionContent>
                        </AccordionItem>
                      );
                    })}
                  </Accordion>
                </section>
              );
            })}
          </div>
        </Panel>

        <Panel title="Public preview" sub="Only published answers appear here. Search and manager filters do not affect this preview.">
          <div className="space-y-6">
            <div>
              <p className="text-xs text-muted-foreground">VYLO HELP CENTRE</p>
              <h2 className="mt-2 text-2xl font-semibold">How can we help?</h2>
              <p className="mt-2 text-sm text-muted-foreground">Find answers about VYLO clients, launchers, memberships and servers.</p>
            </div>
            {!published.length && (
              <EmptyState title="No published answers" description="Publish a question to make it visible to players." />
            )}
            {categories.map((group) => {
              const items = ordered(group).filter((faq) => faq.published);
              if (!items.length) return null;
              return (
                <section key={group}>
                  <h3 className="mb-2 font-semibold">{group}</h3>
                  <Accordion type="multiple">
                    {items.map((faq) => (
                      <AccordionItem key={faq.id} value={faq.id}>
                        <AccordionTrigger className="text-left">{faq.question}</AccordionTrigger>
                        <AccordionContent className="whitespace-pre-wrap text-sm leading-7 text-muted-foreground">
                          {faq.answer}
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </section>
              );
            })}
          </div>
        </Panel>
      </div>

      {editing && (
        <FormModal
          open
          title={editing.id ? "Edit question" : "Create question"}
          fields={fields}
          initial={editing.values}
          onOpenChange={(open) => {
            if (!open) setEditing(null);
          }}
          onSubmit={(values) => {
            const question = values.question.trim();
            if (db.faqs.some((faq) => faq.id !== editing.id && faq.question.toLowerCase() === question.toLowerCase())) {
              return "This question already exists";
            }
            const commit = () => {
              const original = db.faqs.find((faq) => faq.id === editing.id);
              const order =
                original?.category === values.category
                  ? original.order
                  : Math.max(-1, ...ordered(values.category).map((faq) => faq.order)) + 1;
              if (editing.id) actions.update("faqs", editing.id, { ...values, question, order });
              else actions.create("faqs", { ...values, question, order, id: newId("FAQ") });
              setEditing(null);
              toast.success("Question saved");
            };
            const original = db.faqs.find((faq) => faq.id === editing.id);
            if (values.published || original?.published) {
              confirm({
                title: "Save public FAQ changes?",
                description: "The public help centre will reflect these changes.",
                onConfirm: commit,
              });
            } else commit();
           return undefined; }}
        />
      )}

      <DetailSheet
        open={Boolean(view)}
        onOpenChange={(open) => {
          if (!open) setViewId(null);
        }}
        title={view?.question ?? "Question"}
        badges={
          view && (
            <>
              <StatusBadge value={view.category} />
              <StatusBadge value={view.published ? "published" : "draft"} />
            </>
          )
        }
        actions={
          view && (
            <button className={btnSoft} onClick={() => setEditing({ id: view.id, values: { ...view } })}>
              Edit question
            </button>
          )
        }
      >
        <p className="whitespace-pre-wrap text-sm leading-7">{view?.answer}</p>
      </DetailSheet>
    </div>
  );
}
