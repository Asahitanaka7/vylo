import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader, Panel, Field, inputCls, textareaCls, btnPrimary, btnSoft } from "@/components/admin/ui";
import { FormModal, HueTile, opts, useConfirm, useRecordIntent, type FieldDef } from "@/components/admin/kit";
import { useActions, useDB, newId } from "@/lib/vlyo/store";
import type { HomepageConfig } from "@/lib/vlyo/types";
import { inr } from "@/lib/vlyo/format";
import { adminHead } from "@/lib/admin-meta";
export const Route = createFileRoute("/admin/website")({
  head: () => adminHead("Homepage editor", "Compose and preview the VLYO homepage, ecosystem, featured products and news."),
  component: Page,
});
// Optional editor metadata is stored on the singleton, without changing shared domain types.
type Draft = HomepageConfig & {
  heroBadge?: string;
  selectedNewsIds?: string[];
  seo?: { title: string; description: string };
  faqItems?: { id: string; question: string; answer: string }[];
};
type Card = HomepageConfig["ecosystemCards"][number];
type Banner = HomepageConfig["banners"][number];
type HeroForm = Pick<HomepageConfig, "headline" | "description" | "backgroundImage"> & {
  badge: string;
  primaryLabel: string;
  primaryHref: string;
  secondaryLabel: string;
  secondaryHref: string;
};
const cardBlank: Card = { id: "", title: "", text: "", visible: true };
const bannerBlank: Banner = { id: "", text: "", href: "/", active: true, tone: "brand" };
function move<T>(items: T[], index: number, delta: number): T[] {
  const next = [...items];
  const target = index + delta;
  if (target < 0 || target >= next.length) return items;
  const item = next[index];
  if (item === undefined) return items;
  next.splice(index, 1);
  next.splice(target, 0, item);
  return next;
}
const safeHref = (href: string) => /^(\/(?!\/)|https:\/\/)/.test(href);
function Page() {
  const saved = useDB((db) => db.homepage);
  const db = useDB();
  const actions = useActions();
  const confirm = useConfirm();
  const [draft, setDraft] = useState<Draft>(() => structuredClone(saved));
  const [mobile, setMobile] = useState(false);
  const [tab, setTab] = useState("hero");
  const [heroOpen, setHeroOpen] = useState(false);
  const [cardEdit, setCardEdit] = useState<Card | null>(null);
  const [bannerEdit, setBannerEdit] = useState<Banner | null>(null);
  const [selectionOpen, setSelectionOpen] = useState<"products" | "news" | null>(null);
  const [faqEdit, setFaqEdit] = useState<{ id: string; question: string; answer: string } | null>(null);
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const patch = (v: Partial<Draft>) => setDraft((d) => ({ ...d, ...v }));
  const publishedNews = db.news.filter((n) => n.status === "published");
  const newsIds = draft.selectedNewsIds ?? publishedNews.map((n) => n.id);
  const shownNews = newsIds
    .flatMap((id) => {
      const post = publishedNews.find((n) => n.id === id);
      return post ? [post] : [];
    })
    .slice(0, draft.newsCount);
  const faqs =
    draft.faqItems ??
    db.faqs
      .filter((f) => f.published)
      .sort((a, b) => a.order - b.order)
      .map((f) => ({ id: f.id, question: f.question, answer: f.answer }));
  const seo = draft.seo ?? {
    title: "VLYO — Beyond the Game",
    description: "One connected Minecraft ecosystem for play, creation, competition and community.",
  };
  useRecordIntent("homepage", {
    onOpen: () => {
      setTab("hero");
      setHeroOpen(true);
    },
    onCreate: () => setBannerEdit(bannerBlank),
  });
  const changed = () => toast.success("Draft updated — save changes to persist");
  const persist = () => {
    actions.saveSingleton("homepage", draft);
    toast.success("Homepage changes saved");
  };
  const heroInitial: HeroForm = {
    headline: draft.headline,
    description: draft.description,
    backgroundImage: draft.backgroundImage,
    badge: draft.heroBadge ?? "One VLYO ID. Every experience.",
    primaryLabel: draft.primaryCta.label,
    primaryHref: draft.primaryCta.href,
    secondaryLabel: draft.secondaryCta.label,
    secondaryHref: draft.secondaryCta.href,
  };
  const heroFields: FieldDef<HeroForm>[] = [
    { name: "badge", label: "Top badge", span: 2 },
    { name: "headline", label: "Hero headline", required: true, span: 2 },
    { name: "description", label: "Hero description", type: "textarea", required: true, span: 2 },
    {
      name: "backgroundImage",
      label: "Background image",
      type: "image",
      span: 2,
      hint: "Upload an image to store a data URL; use remove to clear it.",
    },
    { name: "primaryLabel", label: "Primary CTA label", required: true },
    {
      name: "primaryHref",
      label: "Primary CTA link",
      required: true,
      validate: (v) => (safeHref(String(v)) ? null : "Use a local /path or HTTPS URL"),
    },
    { name: "secondaryLabel", label: "Secondary CTA label", required: true },
    {
      name: "secondaryHref",
      label: "Secondary CTA link",
      required: true,
      validate: (v) => (safeHref(String(v)) ? null : "Use a local /path or HTTPS URL"),
    },
  ];
  const cardFields: FieldDef<Card>[] = [
    { name: "title", label: "Title", required: true },
    { name: "text", label: "Description", type: "textarea", required: true, span: 2 },
    { name: "visible", label: "Visible", type: "switch" },
  ];
  const bannerFields: FieldDef<Banner>[] = [
    { name: "text", label: "Banner text", required: true, span: 2 },
    { name: "href", label: "Link", required: true, validate: (v) => (safeHref(String(v)) ? null : "Use a local /path or HTTPS URL") },
    { name: "tone", label: "Tone", type: "select", options: opts(["brand", "info", "warning"]) },
    { name: "active", label: "Active", type: "switch" },
  ];
  const reorder = <T,>(items: T[], i: number, delta: number, apply: (next: T[]) => void) => {
    apply(move(items, i, delta));
    changed();
  };
  const orderButtons = <T,>(items: T[], i: number, apply: (next: T[]) => void) => (
    <div className="flex gap-1">
      <button className={btnSoft} disabled={i === 0} aria-label="Move up" onClick={() => reorder(items, i, -1, apply)}>
        ↑
      </button>
      <button className={btnSoft} disabled={i === items.length - 1} aria-label="Move down" onClick={() => reorder(items, i, 1, apply)}>
        ↓
      </button>
    </div>
  );
  const remove = (title: string, run: () => void) =>
    confirm({
      title,
      destructive: true,
      onConfirm: () => {
        run();
        changed();
      },
    });
  const previewSection = (id: string) => {
    if (id === "hero")
      return (
        <div className="relative overflow-hidden rounded-2xl border border-border p-6 text-center">
          {draft.backgroundImage && (
            <img src={draft.backgroundImage} alt="Homepage background" className="absolute inset-0 h-full w-full object-cover opacity-20" />
          )}
          <div className="relative">
            <p className="text-xs text-brand-4">{draft.heroBadge ?? "One VLYO ID. Every experience."}</p>
            <h2 className="mt-4 text-3xl font-semibold">{draft.headline}</h2>
            <p className="mt-4 text-sm text-muted-foreground">{draft.description}</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <a href={safeHref(draft.primaryCta.href) ? draft.primaryCta.href : "#"} className={btnPrimary}>
                {draft.primaryCta.label}
              </a>
              <a href={safeHref(draft.secondaryCta.href) ? draft.secondaryCta.href : "#"} className={btnSoft}>
                {draft.secondaryCta.label}
              </a>
            </div>
          </div>
        </div>
      );
    if (id === "ecosystem")
      return (
        <div className={`grid gap-3 ${mobile ? "" : "sm:grid-cols-2"}`}>
          {draft.ecosystemCards
            .filter((c) => c.visible)
            .map((c) => (
              <div key={c.id} className="rounded-xl border border-border p-4">
                <h3 className="font-medium">{c.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{c.text}</p>
              </div>
            ))}
        </div>
      );
    if (id === "featured")
      return (
        <div className={`grid gap-3 ${mobile ? "" : "sm:grid-cols-2"}`}>
          {draft.featuredProductIds
            .map((id) => db.storeProducts.find((p) => p.id === id))
            .filter((p): p is NonNullable<typeof p> => p !== undefined && p.availability !== "hidden")
            .map((p) => (
              <div key={p.id} className="flex items-center gap-3 rounded-xl border border-border p-4">
                <HueTile hue={p.hue} image={p.image} label={p.name} />
                <div>
                  <h3 className="font-medium">{p.name}</h3>
                  <p className="text-sm text-muted-foreground">{inr(p.price)}</p>
                </div>
              </div>
            ))}
        </div>
      );
    if (id === "news")
      return (
        <div className="space-y-3">
          {shownNews.map((n) => (
            <article key={n.id} className="rounded-xl border border-border p-4">
              <h3 className="font-medium">{n.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{n.excerpt}</p>
            </article>
          ))}
          {!shownNews.length && <p className="text-sm text-muted-foreground">No published news selected.</p>}
        </div>
      );
    if (id === "faq")
      return (
        <div className="space-y-3">
          {faqs.map((f) => (
            <div key={f.id}>
              <h3 className="font-medium">{f.question}</h3>
              <p className="text-sm text-muted-foreground">{f.answer}</p>
            </div>
          ))}
        </div>
      );
    if (id === "editions")
      return <p className="text-sm text-muted-foreground">Lite & Studio — free. Private — ₹349/month. Private+ — ₹799/month.</p>;
    if (id === "download") return <p className="text-sm">VLYO Launcher for Windows & Android. One identity across your worlds.</p>;
    if (id === "esports") return <p className="text-sm">Compete in ranked BedWars, SkyWars and VLYO tournaments.</p>;
    return <p className="text-sm text-muted-foreground">{draft.sections.find((s) => s.id === id)?.name}</p>;
  };
  return (
    <>
      <PageHeader
        title="Homepage editor"
        sub={
          dirty
            ? "Unsaved changes — your preview uses the current draft."
            : "All changes saved. Edit the homepage without changing shared content."
        }
        actions={
          <>
            <button
              className={btnSoft}
              disabled={!dirty}
              onClick={() =>
                confirm({
                  title: "Discard unsaved homepage changes?",
                  destructive: true,
                  onConfirm: () => {
                    setDraft(structuredClone(saved));
                    toast.success("Draft discarded");
                  },
                })
              }
            >
              Discard
            </button>
            <button className={btnPrimary} disabled={!dirty} onClick={persist}>
              Save changes
            </button>
            <button
              className={btnSoft}
              onClick={() =>
                confirm({
                  title: "Publish homepage?",
                  description: "Saves this draft and logs a publish entry in this preview. The live site is not changed.",
                  onConfirm: () => {
                    actions.saveSingleton("homepage", draft);
                    actions.log({
                      action: "publish",
                      module: "homepage",
                      recordId: "homepage",
                      recordLabel: "Homepage",
                      summary: "Published homepage preview",
                      before: "",
                      after: draft.headline,
                    });
                    toast.success("Homepage published in preview");
                  },
                })
              }
            >
              Publish
            </button>
          </>
        }
      />
      <div className="grid min-w-0 gap-6 xl:grid-cols-2">
        <div className="min-w-0">
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="mb-5 h-auto flex-wrap justify-start">
              {[
                ["hero", "Hero"],
                ["sections", "Sections"],
                ["eco", "Ecosystem"],
                ["products", "Featured products"],
                ["banners", "Banners"],
                ["news", "News"],
                ["faq", "FAQ"],
                ["seo", "SEO & social"],
              ].map(([value, label]) => (
                <TabsTrigger key={value} value={value!}>
                  {label}
                </TabsTrigger>
              ))}
            </TabsList>
            <TabsContent value="hero">
              <Panel
                title="Hero text"
                action={
                  <button className={btnSoft} onClick={() => setHeroOpen(true)}>
                    Edit hero
                  </button>
                }
              >
                <div className="space-y-4 p-5">
                  <h2 className="text-xl font-semibold">{draft.headline}</h2>
                  <p className="text-sm text-muted-foreground">{draft.description}</p>
                  {draft.backgroundImage ? (
                    <>
                      <img src={draft.backgroundImage} alt="Hero background preview" className="h-40 w-full rounded-xl object-cover" />
                      <button className={btnSoft} onClick={() => remove("Remove background image?", () => patch({ backgroundImage: "" }))}>
                        Remove background
                      </button>
                    </>
                  ) : (
                    <p className="text-xs text-muted-foreground">No background image. Edit hero to upload one.</p>
                  )}
                  <p className="text-xs">
                    {draft.primaryCta.label} → {draft.primaryCta.href}
                  </p>
                  <p className="text-xs">
                    {draft.secondaryCta.label} → {draft.secondaryCta.href}
                  </p>
                </div>
              </Panel>
            </TabsContent>
            <TabsContent value="sections">
              <Panel title="Page sections" sub="Toggle visibility and change the order.">
                <div className="divide-y divide-border">
                  {draft.sections.map((s, i) => (
                    <div key={s.id} className="flex flex-wrap items-center gap-3 p-4">
                      <span className="flex-1 text-sm">{s.name}</span>
                      {orderButtons(draft.sections, i, (sections) => patch({ sections }))}
                      <Switch
                        aria-label={`Show ${s.name}`}
                        checked={s.visible}
                        onCheckedChange={(visible) => {
                          patch({ sections: draft.sections.map((x) => (x.id === s.id ? { ...x, visible } : x)) });
                          changed();
                        }}
                      />
                    </div>
                  ))}
                </div>
              </Panel>
            </TabsContent>
            <TabsContent value="eco">
              <Panel
                title="Ecosystem products"
                action={
                  <button className={btnSoft} onClick={() => setCardEdit(cardBlank)}>
                    Add card
                  </button>
                }
              >
                <div className="space-y-3 p-5">
                  {draft.ecosystemCards.map((c, i) => (
                    <div key={c.id} className="space-y-3 rounded-xl border border-border p-4">
                      <h3 className="font-medium">{c.title}</h3>
                      <p className="text-sm text-muted-foreground">{c.text}</p>
                      <div className="flex flex-wrap items-center gap-2">
                        <button className={btnSoft} onClick={() => setCardEdit(c)}>
                          Edit
                        </button>
                        {orderButtons(draft.ecosystemCards, i, (ecosystemCards) => patch({ ecosystemCards }))}
                        <Switch
                          aria-label={`Show ${c.title}`}
                          checked={c.visible}
                          onCheckedChange={(visible) => {
                            patch({ ecosystemCards: draft.ecosystemCards.map((x) => (x.id === c.id ? { ...x, visible } : x)) });
                            changed();
                          }}
                        />
                        <button
                          className={btnSoft}
                          onClick={() =>
                            remove(`Delete ${c.title}?`, () => patch({ ecosystemCards: draft.ecosystemCards.filter((x) => x.id !== c.id) }))
                          }
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </Panel>
            </TabsContent>
            <TabsContent value="products">
              <Panel
                title="Featured products"
                action={
                  <button className={btnSoft} onClick={() => setSelectionOpen("products")}>
                    Pick products
                  </button>
                }
              >
                <div className="space-y-3 p-5">
                  {draft.featuredProductIds.map((id, i) => (
                    <div key={id} className="flex flex-wrap items-center gap-2">
                      <span className="flex-1 text-sm">{db.storeProducts.find((p) => p.id === id)?.name ?? `${id} (removed)`}</span>
                      {orderButtons(draft.featuredProductIds, i, (featuredProductIds) => patch({ featuredProductIds }))}
                      <button
                        className={btnSoft}
                        onClick={() =>
                          remove("Remove featured product?", () =>
                            patch({ featuredProductIds: draft.featuredProductIds.filter((x) => x !== id) }),
                          )
                        }
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </Panel>
            </TabsContent>
            <TabsContent value="banners">
              <Panel
                title="Homepage banners"
                action={
                  <button className={btnSoft} onClick={() => setBannerEdit(bannerBlank)}>
                    Add banner
                  </button>
                }
              >
                <div className="space-y-3 p-5">
                  {draft.banners.map((b) => (
                    <div key={b.id} className="space-y-3 rounded-xl border border-border p-4">
                      <p className="text-sm">{b.text}</p>
                      <p className="text-xs text-muted-foreground">
                        {b.tone} · {b.href}
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <Switch
                          aria-label={`Activate ${b.text}`}
                          checked={b.active}
                          onCheckedChange={(active) => {
                            patch({ banners: draft.banners.map((x) => (x.id === b.id ? { ...x, active } : x)) });
                            changed();
                          }}
                        />
                        <button className={btnSoft} onClick={() => setBannerEdit(b)}>
                          Edit
                        </button>
                        <button
                          className={btnSoft}
                          onClick={() => remove("Delete banner?", () => patch({ banners: draft.banners.filter((x) => x.id !== b.id) }))}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </Panel>
            </TabsContent>
            <TabsContent value="news">
              <Panel
                title="News section"
                action={
                  <button className={btnSoft} onClick={() => setSelectionOpen("news")}>
                    Choose published news
                  </button>
                }
              >
                <div className="space-y-4 p-5">
                  <Field label="Number of news items">
                    <input
                      type="number"
                      min={0}
                      max={20}
                      className={inputCls}
                      value={draft.newsCount}
                      onChange={(e) => patch({ newsCount: Math.max(0, Math.min(20, Math.trunc(Number(e.target.value) || 0))) })}
                    />
                  </Field>
                  {newsIds.map((id, i) => {
                    const post = publishedNews.find((n) => n.id === id);
                    return post ? (
                      <div key={id} className="flex flex-wrap items-center gap-2">
                        <span className="flex-1 text-sm">{post.title}</span>
                        {orderButtons(newsIds, i, (selectedNewsIds) => patch({ selectedNewsIds }))}
                      </div>
                    ) : null;
                  })}
                  <p className="text-xs text-muted-foreground">The first {draft.newsCount} selected published items are displayed.</p>
                </div>
              </Panel>
            </TabsContent>
            <TabsContent value="faq">
              <Panel
                title="Frequently asked questions"
                action={
                  <button className={btnSoft} onClick={() => setFaqEdit({ id: "", question: "", answer: "" })}>
                    Add FAQ
                  </button>
                }
              >
                <div className="space-y-3 p-5">
                  {faqs.map((f) => (
                    <div key={f.id} className="space-y-3 rounded-xl border border-border p-4">
                      <h3 className="text-sm font-medium">{f.question}</h3>
                      <p className="text-sm text-muted-foreground">{f.answer}</p>
                      <div className="flex gap-2">
                        <button className={btnSoft} onClick={() => setFaqEdit(f)}>
                          Edit
                        </button>
                        <button
                          className={btnSoft}
                          onClick={() => remove("Delete homepage FAQ?", () => patch({ faqItems: faqs.filter((x) => x.id !== f.id) }))}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </Panel>
            </TabsContent>
            <TabsContent value="seo">
              <Panel title="Search & social sharing">
                <div className="space-y-4 p-5">
                  <Field label="Page title" hint={`${seo.title.length}/60 characters`}>
                    <input
                      className={inputCls}
                      maxLength={60}
                      value={seo.title}
                      onChange={(e) => patch({ seo: { ...seo, title: e.target.value } })}
                    />
                  </Field>
                  <Field label="Description" hint={`${seo.description.length}/160 characters`}>
                    <textarea
                      className={textareaCls}
                      maxLength={160}
                      value={seo.description}
                      onChange={(e) => patch({ seo: { ...seo, description: e.target.value } })}
                    />
                  </Field>
                  <div className="rounded-xl border border-border p-4">
                    <p className="text-xs text-muted-foreground">Google preview · vlyo.gg</p>
                    <h3 className="mt-2 text-brand-4">{seo.title}</h3>
                    <p className="mt-2 text-sm text-muted-foreground">{seo.description}</p>
                  </div>
                </div>
              </Panel>
            </TabsContent>
          </Tabs>
        </div>
        <Panel
          title="Live homepage preview"
          action={
            <div className="flex gap-2">
              <button
                className={btnSoft}
                aria-pressed={!mobile}
                onClick={() => {
                  setMobile(false);
                  toast.info("Desktop preview");
                }}
              >
                Desktop
              </button>
              <button
                className={btnSoft}
                aria-pressed={mobile}
                onClick={() => {
                  setMobile(true);
                  toast.info("Mobile preview");
                }}
              >
                Mobile
              </button>
            </div>
          }
        >
          <div className={`mx-auto w-full space-y-5 p-4 ${mobile ? "max-w-sm" : ""}`}>
            {draft.banners
              .filter((b) => b.active)
              .map((b) => (
                <a
                  key={b.id}
                  href={safeHref(b.href) ? b.href : "#"}
                  className={`block rounded-xl border border-border p-3 text-sm ${b.tone === "brand" ? "bg-brand-gradient text-primary-foreground" : b.tone === "warning" ? "bg-chart-3/10 text-chart-3" : "bg-chart-4/10 text-chart-4"}`}
                >
                  {b.text}
                </a>
              ))}
            {draft.sections
              .filter((s) => s.visible)
              .map((s) => (
                <section key={s.id} className="space-y-3">
                  {s.id !== "hero" && <h2 className="text-lg font-semibold">{s.name}</h2>}
                  {previewSection(s.id)}
                </section>
              ))}
          </div>
        </Panel>
      </div>
      <FormModal
        wide
        open={heroOpen}
        onOpenChange={setHeroOpen}
        title="Edit homepage hero"
        initial={heroInitial}
        fields={heroFields}
        onSubmit={(v) => {
          patch({
            headline: v.headline,
            description: v.description,
            backgroundImage: v.backgroundImage,
            heroBadge: v.badge,
            primaryCta: { label: v.primaryLabel, href: v.primaryHref },
            secondaryCta: { label: v.secondaryLabel, href: v.secondaryHref },
          });
          setHeroOpen(false);
          changed();
        }}
      />
      <FormModal
        open={!!cardEdit}
        onOpenChange={(open) => {
          if (!open) setCardEdit(null);
        }}
        title={cardEdit?.id ? "Edit ecosystem card" : "Add ecosystem card"}
        initial={cardEdit ?? cardBlank}
        fields={cardFields}
        onSubmit={(v) => {
          patch({
            ecosystemCards: v.id
              ? draft.ecosystemCards.map((c) => (c.id === v.id ? v : c))
              : [...draft.ecosystemCards, { ...v, id: newId("ECO") }],
          });
          setCardEdit(null);
          changed();
        }}
      />
      <FormModal
        open={!!bannerEdit}
        onOpenChange={(open) => {
          if (!open) setBannerEdit(null);
        }}
        title={bannerEdit?.id ? "Edit banner" : "Add banner"}
        initial={bannerEdit ?? bannerBlank}
        fields={bannerFields}
        onSubmit={(v) => {
          patch({ banners: v.id ? draft.banners.map((b) => (b.id === v.id ? v : b)) : [...draft.banners, { ...v, id: newId("BANNER") }] });
          setBannerEdit(null);
          changed();
        }}
      />
      <FormModal
        open={!!selectionOpen}
        onOpenChange={(open) => {
          if (!open) setSelectionOpen(null);
        }}
        title={selectionOpen === "products" ? "Pick featured products" : "Choose published news"}
        initial={{ ids: selectionOpen === "products" ? draft.featuredProductIds : newsIds }}
        fields={[
          {
            name: "ids",
            label: selectionOpen === "products" ? "Products" : "Published news",
            type: "multiselect",
            options:
              selectionOpen === "products"
                ? db.storeProducts.map((p) => ({ value: p.id, label: p.name }))
                : publishedNews.map((n) => ({ value: n.id, label: n.title })),
          },
        ]}
        onSubmit={(v) => {
          if (selectionOpen === "products") patch({ featuredProductIds: v.ids });
          else patch({ selectedNewsIds: v.ids });
          setSelectionOpen(null);
          changed();
        }}
      />
      <FormModal
        open={!!faqEdit}
        onOpenChange={(open) => {
          if (!open) setFaqEdit(null);
        }}
        title={faqEdit?.id ? "Edit homepage FAQ" : "Add homepage FAQ"}
        initial={faqEdit ?? { id: "", question: "", answer: "" }}
        fields={[
          { name: "question", label: "Question", required: true, span: 2 },
          { name: "answer", label: "Answer", type: "textarea", required: true, span: 2 },
        ]}
        onSubmit={(v) => {
          patch({ faqItems: v.id ? faqs.map((f) => (f.id === v.id ? v : f)) : [...faqs, { ...v, id: newId("HFAQ") }] });
          setFaqEdit(null);
          changed();
        }}
      />
    </>
  );
}
