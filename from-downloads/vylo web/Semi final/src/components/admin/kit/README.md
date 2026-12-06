# VLYO admin kit

Building blocks every admin module page uses. Keep pages consistent by composing these instead of hand-rolling tables or dialogs.

## Data

- `useDB()` / `useDB(db => db.users)` — read the in-memory store (`src/lib/vlyo/store.tsx`). Selectors may return new arrays.
- `useActions()` — the only way to change data. Every call writes an audit log entry automatically.
  - `create(key, record, meta?)`, `update(key, id, patch | fn, meta?)`, `updateMany(key, ids, patch)`, `remove(key, id)`, `removeMany(key, ids)`, `replace(key, rows)`
  - `saveSingleton("settings" | "homepage", patch)`, `log({...})`, `notify(title, body, module)`, `setIntent(...)`
  - `meta = { summary?: string; silent?: boolean; action?: "create" | "update" | "delete" | "status" | "publish" | "export" | "login" }`
- `newId("PREFIX")` — unique ids for new records.
- Types live in `src/lib/vlyo/types.ts`; seed data in `src/lib/vlyo/seed.ts`; derived numbers in `src/lib/vlyo/selectors.ts`; formatting in `src/lib/vlyo/format.ts` (`inr`, `num`, `compact`, `fmtDate`, `fmtDateTime`, `ago`).

## UI (`import { … } from "@/components/admin/kit"`)

- `DataTable` — search, tabs (with counts), select filters, date range, sorting, pagination, bulk selection, row action menu, CSV export, simulated loading + empty states.
- `FormModal` — schema-driven create/edit form with validation. Field types: text, email, url, number, textarea, select, switch, date, datetime, tags, multiselect, image, color. `opts([...])` builds select options. Return a string from `onSubmit` to show an error.
- `useConfirm()` — confirmation dialog; `confirm({ title, description, destructive, confirmLabel, input?, onConfirm })`.
- `DetailSheet` — right-hand detail panel with badges, action bar and tabs.
- `UserCell`, `AdminCell`, `EditionBadge`, `KeyValues`, `Timeline`, `MiniStat` + `StatStrip`, `Meter`, `HueTile`, `SectionTitle`, `EmptyState`, `LoadingRows`.
- `TrendChart`, `BarsChart`, `DonutChart` — recharts wrappers using theme chart colours.
- `useRecordIntent(moduleKey, { onOpen, onCreate })` — open a record or the create modal when arriving from global search or dashboard quick actions.

Older primitives in `src/components/admin/ui.tsx`: `PageHeader`, `Panel`, `StatCard`, `StatusBadge`, `Avatar`, `btnPrimary`, `btnSoft`, `inputCls`, `textareaCls`, `Segmented`, `Field`.

Reference implementation: `src/routes/admin.users.tsx`.
