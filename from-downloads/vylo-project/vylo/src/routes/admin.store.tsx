import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader, btnPrimary } from "@/components/admin/ui";
import {
  DataTable,
  FormModal,
  HueTile,
  Meter,
  opts,
  useConfirm,
  useRecordIntent,
  type Column,
  type FieldDef,
} from "@/components/admin/kit";
import { useActions, useDB, newId } from "@/lib/vlyo/store";
import type { StoreProduct, Coupon } from "@/lib/vlyo/types";
import { fmtDate, inr } from "@/lib/vlyo/format";
import { adminHead } from "@/lib/admin-meta";
export const Route = createFileRoute("/admin/store")({
  head: () => adminHead("Store", "Manage VYLO memberships, cosmetics, bundles and promotional coupons."),
  component: Page,
});
type ProductForm = Omit<StoreProduct, "id" | "sales" | "createdAt">;
type CouponForm = Omit<Coupon, "id" | "uses">;
const productBlank: ProductForm = {
  name: "",
  description: "",
  category: "Membership",
  price: 349,
  compareAt: 0,
  image: "",
  hue: 270,
  availability: "available",
  featured: false,
  stock: -1,
  includes: [],
};
const couponBlank: CouponForm = { code: "", kind: "percent", value: 10, limit: 0, expiresAt: "", active: true };
function Page() {
  const db = useDB();
  const actions = useActions();
  const confirm = useConfirm();
  const [tab, setTab] = useState("products");
  const [productEdit, setProductEdit] = useState<{ id: string | null; values: ProductForm } | null>(null);
  const [couponEdit, setCouponEdit] = useState<{ id: string | null; values: CouponForm } | null>(null);
  const createProduct = () => setProductEdit({ id: null, values: productBlank });
  useRecordIntent("store", {
    onOpen: (id) => {
      const p = db.storeProducts.find((p) => p.id === id);
      const c = db.coupons.find((c) => c.id === id);
      if (p) {
        setTab("products");
        setProductEdit({ id, values: p });
      } else if (c) {
        setTab("coupons");
        setCouponEdit({ id, values: c });
      } else toast.error("Store record not found");
    },
    onCreate: () => {
      setTab("products");
      createProduct();
    },
  });
  const productFields: FieldDef<ProductForm>[] = [
    { name: "name", label: "Name", required: true },
    { name: "category", label: "Category", type: "select", options: opts(["Membership", "Cosmetic", "Bundle"]) },
    { name: "description", label: "Description", type: "textarea", span: 2, required: true },
    { name: "price", label: "Price (₹)", type: "number", min: 0, required: true },
    {
      name: "compareAt",
      label: "Compare-at price (₹)",
      type: "number",
      min: 0,
      hint: "0 means no comparison price.",
      validate: (v, values) =>
        Number(v) === 0 || Number(v) >= values.price ? null : "Compare-at price must be at least the selling price",
    },
    { name: "image", label: "Product image", type: "image", span: 2 },
    { name: "hue", label: "Hue colour (0–360)", type: "number", min: 0, max: 360 },
    { name: "availability", label: "Availability", type: "select", options: opts(["available", "hidden", "sold_out", "scheduled"]) },
    { name: "featured", label: "Featured product", type: "switch" },
    {
      name: "stock",
      label: "Stock",
      type: "number",
      min: -1,
      hint: "-1 means unlimited stock.",
      validate: (v) => (Number.isSafeInteger(v) ? null : "Stock must be a whole number"),
    },
    {
      name: "includes",
      label: "Bundle cosmetics",
      type: "multiselect",
      options: db.cosmetics.map((c) => ({ value: c.id, label: c.name })),
      hidden: (v) => v.category !== "Bundle",
      span: 2,
    },
  ];
  const couponFields: FieldDef<CouponForm>[] = [
    {
      name: "code",
      label: "Coupon code",
      required: true,
      hint: "Converted to uppercase on save.",
      validate: (v) => (/^[A-Za-z0-9_-]{2,32}$/.test(String(v).trim()) ? null : "Use 2–32 letters, numbers, hyphens or underscores"),
    },
    { name: "kind", label: "Discount kind", type: "select", options: opts(["percent", "flat"]) },
    {
      name: "value",
      label: "Discount value",
      type: "number",
      min: 0.01,
      required: true,
      validate: (v, values) => (values.kind === "percent" && Number(v) > 100 ? "Percentage cannot exceed 100" : null),
    },
    {
      name: "limit",
      label: "Usage limit",
      type: "number",
      min: 0,
      hint: "0 means unlimited uses.",
      validate: (v) => (Number.isSafeInteger(v) ? null : "Limit must be a whole number"),
    },
    { name: "expiresAt", label: "Expires", type: "date", hint: "Leave empty for no expiry." },
    { name: "active", label: "Active", type: "switch" },
  ];
  const productChange = (p: StoreProduct, patch: Partial<StoreProduct>, title: string) =>
    confirm({
      title,
      onConfirm: () => {
        actions.update("storeProducts", p.id, patch);
        toast.success("Product updated");
      },
    });
  const couponToggle = (c: Coupon, active: boolean) =>
    confirm({
      title: `${active ? "Activate" : "Deactivate"} ${c.code}?`,
      onConfirm: () => {
        actions.update("coupons", c.id, { active });
        toast.success("Coupon updated");
      },
    });
  const removeProducts = (rows: StoreProduct[]) =>
    confirm({
      title: `Delete ${rows.length} product(s)?`,
      destructive: true,
      description: "Existing order items remain in the ledger. Deleted products will be removed from homepage selections.",
      onConfirm: () => {
        const ids = rows.map((p) => p.id);
        actions.removeMany("storeProducts", ids);
        actions.saveSingleton("homepage", {
          featuredProductIds: actions.getState().homepage.featuredProductIds.filter((id) => !ids.includes(id)),
        });
        toast.success("Products deleted");
      },
    });
  const productColumns: Column<StoreProduct>[] = [
    {
      id: "product",
      header: "Product",
      cell: (p) => (
        <div className="flex items-center gap-3">
          <HueTile hue={p.hue} image={p.image} label={p.name} />
          <div className="min-w-0">
            <p className="font-medium">{p.name}</p>
            <p className="max-w-56 truncate text-xs text-muted-foreground">{p.description}</p>
          </div>
        </div>
      ),
      sort: (p) => p.name,
      csv: (p) => p.name,
    },
    { id: "category", header: "Category", cell: (p) => p.category, sort: (p) => p.category },
    {
      id: "price",
      header: "Price",
      cell: (p) => (
        <div>
          {inr(p.price)}
          {p.compareAt > p.price && <p className="text-xs text-muted-foreground line-through">{inr(p.compareAt)}</p>}
        </div>
      ),
      sort: (p) => p.price,
    },
    { id: "stock", header: "Stock", cell: (p) => (p.stock === -1 ? "Unlimited" : p.stock), sort: (p) => p.stock },
    { id: "sales", header: "Sales", cell: (p) => p.sales, sort: (p) => p.sales },
    { id: "availability", header: "Availability", cell: (p) => p.availability.replaceAll("_", " "), sort: (p) => p.availability },
    {
      id: "featured",
      header: "Featured",
      cell: (p) => (
        <span onClick={(e) => e.stopPropagation()}>
          <Switch
            aria-label={`Feature ${p.name}`}
            checked={p.featured}
            onCheckedChange={(featured) => productChange(p, { featured }, `${featured ? "Feature" : "Unfeature"} ${p.name}?`)}
          />
        </span>
      ),
      csv: (p) => p.featured,
    },
  ];
  const couponColumns: Column<Coupon>[] = [
    { id: "code", header: "Code", cell: (c) => <span className="font-mono">{c.code}</span>, sort: (c) => c.code },
    {
      id: "discount",
      header: "Discount",
      cell: (c) => (c.kind === "percent" ? `${c.value}%` : inr(c.value)),
      csv: (c) => (c.kind === "percent" ? `${c.value}%` : inr(c.value)),
    },
    {
      id: "uses",
      header: "Uses / limit",
      cell: (c) => (
        <div>
          <p className="mb-2 text-xs">
            {c.uses} / {c.limit || "Unlimited"}
          </p>
          <Meter value={c.uses} max={c.limit || Math.max(c.uses, 1)} />
        </div>
      ),
      sort: (c) => c.uses,
    },
    { id: "expires", header: "Expires", cell: (c) => (c.expiresAt ? fmtDate(c.expiresAt) : "Never"), sort: (c) => c.expiresAt },
    {
      id: "active",
      header: "Active",
      cell: (c) => (
        <span onClick={(e) => e.stopPropagation()}>
          <Switch aria-label={`Activate ${c.code}`} checked={c.active} onCheckedChange={(active) => couponToggle(c, active)} />
        </span>
      ),
      csv: (c) => c.active,
    },
  ];
  return (
    <>
      <PageHeader
        title="Store"
        sub="Memberships, cosmetics, bundles and promotional codes for the VYLO ecosystem."
        actions={
          <button
            className={btnPrimary}
            onClick={() => (tab === "products" ? createProduct() : setCouponEdit({ id: null, values: couponBlank }))}
          >
            {tab === "products" ? "Create product" : "Create coupon"}
          </button>
        }
      />
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="mb-6">
          <TabsTrigger value="products">Products</TabsTrigger>
          <TabsTrigger value="coupons">Coupons</TabsTrigger>
        </TabsList>
        <TabsContent value="products">
          <h2 className="mb-3 text-sm font-semibold">Featured products</h2>
          <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {db.storeProducts
              .filter((p) => p.featured)
              .slice(0, 8)
              .map((p) => (
                <button
                  key={p.id}
                  className="flex items-center gap-3 rounded-2xl border border-border bg-card-premium p-4 text-left"
                  onClick={() => setProductEdit({ id: p.id, values: p })}
                >
                  <HueTile hue={p.hue} image={p.image} label={p.name} />
                  <span>
                    <span className="block text-sm font-medium">{p.name}</span>
                    <span className="text-xs text-muted-foreground">{inr(p.price)}</span>
                  </span>
                </button>
              ))}
          </div>
          <DataTable
            rows={db.storeProducts}
            columns={productColumns}
            exportName="vylo-products"
            search={(p) => `${p.name} ${p.description} ${p.category}`}
            tabs={[
              { value: "all", label: "All", filter: () => true },
              ...(["Membership", "Cosmetic", "Bundle"] as const).map((category) => ({
                value: category,
                label: `${category}s`,
                filter: (p: StoreProduct) => p.category === category,
              })),
            ]}
            filters={[
              {
                id: "availability",
                label: "Availability",
                options: opts(["available", "hidden", "sold_out", "scheduled"]),
                get: (p) => p.availability,
              },
            ]}
            onRowClick={(p) => setProductEdit({ id: p.id, values: p })}
            rowActions={[
              { label: "Edit", onSelect: (p) => setProductEdit({ id: p.id, values: p }) },
              {
                label: "Duplicate",
                onSelect: (p) => {
                  actions.create("storeProducts", {
                    ...p,
                    id: newId("SP"),
                    name: `${p.name} (copy)`,
                    featured: false,
                    availability: "hidden",
                    sales: 0,
                    createdAt: new Date().toISOString(),
                  });
                  toast.success("Hidden product copy created");
                },
              },
              { label: "Feature", hidden: (p) => p.featured, onSelect: (p) => productChange(p, { featured: true }, `Feature ${p.name}?`) },
              {
                label: "Unfeature",
                hidden: (p) => !p.featured,
                onSelect: (p) => productChange(p, { featured: false }, `Unfeature ${p.name}?`),
              },
              {
                label: "Hide",
                hidden: (p) => p.availability === "hidden",
                onSelect: (p) => productChange(p, { availability: "hidden" }, `Hide ${p.name}?`),
              },
              {
                label: "Show",
                hidden: (p) => p.availability !== "hidden",
                onSelect: (p) => productChange(p, { availability: p.stock === 0 ? "sold_out" : "available" }, `Show ${p.name}?`),
              },
              { label: "Delete", destructive: true, onSelect: (p) => removeProducts([p]) },
            ]}
            bulkActions={[
              {
                label: "Hide selected",
                onRun: (rows) =>
                  confirm({
                    title: `Hide ${rows.length} products?`,
                    onConfirm: () => {
                      actions.updateMany(
                        "storeProducts",
                        rows.map((p) => p.id),
                        { availability: "hidden" },
                      );
                      toast.success("Products hidden");
                    },
                  }),
              },
              { label: "Delete selected", destructive: true, onRun: removeProducts },
            ]}
            empty={{ title: "No products found", description: "Create a membership, cosmetic or bundle to stock the store." }}
          />
        </TabsContent>
        <TabsContent value="coupons">
          <DataTable
            rows={db.coupons}
            columns={couponColumns}
            exportName="vylo-coupons"
            search={(c) => c.code}
            onRowClick={(c) => setCouponEdit({ id: c.id, values: c })}
            rowActions={[
              { label: "Edit", onSelect: (c) => setCouponEdit({ id: c.id, values: c }) },
              {
                label: "Copy code",
                onSelect: (c) => {
                  void navigator.clipboard
                    .writeText(c.code)
                    .then(() => {
                      actions.log({
                        action: "update",
                        module: "store",
                        recordId: c.id,
                        recordLabel: c.code,
                        summary: "Copied coupon code",
                        before: "",
                        after: "",
                      });
                      toast.success("Coupon code copied");
                    })
                    .catch(() => toast.error("Clipboard unavailable"));
                },
              },
              {
                label: "Delete",
                destructive: true,
                onSelect: (c) =>
                  confirm({
                    title: `Delete ${c.code}?`,
                    destructive: true,
                    onConfirm: () => {
                      actions.remove("coupons", c.id);
                      toast.success("Coupon deleted");
                    },
                  }),
              },
            ]}
            empty={{ title: "No coupons found", description: "Create a promotional code for VYLO players." }}
          />
        </TabsContent>
      </Tabs>
      <FormModal
        wide
        open={!!productEdit}
        onOpenChange={(open) => {
          if (!open) setProductEdit(null);
        }}
        title={productEdit?.id ? "Edit product" : "Create product"}
        initial={productEdit?.values ?? productBlank}
        fields={productFields}
        onSubmit={(v) => {
          const patch = { ...v, name: v.name.trim(), includes: v.category === "Bundle" ? v.includes : [] };
          if (v.category === "Bundle" && v.includes.some((id) => !actions.getState().cosmetics.some((c) => c.id === id)))
            return "Select existing cosmetics for the bundle";
          const commit = () => {
            if (productEdit?.id) actions.update("storeProducts", productEdit.id, patch);
            else actions.create("storeProducts", { ...patch, id: newId("SP"), sales: 0, createdAt: new Date().toISOString() });
            setProductEdit(null);
            toast.success("Product saved");
          };
          confirm({
            title: "Save product changes?",
            description: "Updates product pricing and availability in the preview store.",
            onConfirm: commit,
          });
          return undefined;
        }}
      />
      <FormModal
        open={!!couponEdit}
        onOpenChange={(open) => {
          if (!open) setCouponEdit(null);
        }}
        title={couponEdit?.id ? "Edit coupon" : "Create coupon"}
        initial={couponEdit?.values ?? couponBlank}
        fields={couponFields}
        onSubmit={(v) => {
          const code = v.code.trim().toUpperCase();
          if (actions.getState().coupons.some((c) => c.id !== couponEdit?.id && c.code.toUpperCase() === code))
            return "This coupon code already exists";
          const existing = actions.getState().coupons.find((c) => c.id === couponEdit?.id);
          if (v.limit && existing && v.limit < existing.uses) return "Limit cannot be below current uses";
          confirm({
            title: "Save coupon?",
            onConfirm: () => {
              if (couponEdit?.id) actions.update("coupons", couponEdit.id, { ...v, code });
              else actions.create("coupons", { ...v, code, id: newId("CP"), uses: 0 });
              setCouponEdit(null);
              toast.success("Coupon saved");
            },
          });
          return undefined;
        }}
      />
    </>
  );
}
