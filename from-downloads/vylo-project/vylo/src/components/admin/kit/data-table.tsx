import { allLabel } from "@/lib/vlyo/format";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Download, FilterX, MoreHorizontal, Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { exportCsv } from "@/lib/admin-csv";
import { inputCls, SearchInput, btnSoft } from "../ui";

export interface Column<T> {
  id: string;
  header: string;
  cell: (row: T) => ReactNode;
  /** Enables sorting on this column. */
  sort?: (row: T) => string | number;
  /** Value written to CSV exports (defaults to sort value). */
  csv?: (row: T) => string | number | boolean;
  className?: string;
  /** Hide on small screens. */
  hideBelow?: "sm" | "md" | "lg" | "xl";
  align?: "left" | "right";
}
export interface FilterDef<T> {
  id: string;
  label: string;
  options: { value: string; label: string }[];
  get: (row: T) => string | string[];
}
export interface TabDef<T> {
  value: string;
  label: string;
  filter: (row: T) => boolean;
}
export interface RowAction<T> {
  label: string;
  icon?: LucideIcon;
  onSelect: (row: T) => void;
  hidden?: (row: T) => boolean;
  destructive?: boolean;
  separatorBefore?: boolean;
}
export interface BulkAction<T> {
  label: string;
  icon?: LucideIcon;
  onRun: (rows: T[]) => void;
  destructive?: boolean;
}

const hideCls = { sm: "hidden sm:table-cell", md: "hidden md:table-cell", lg: "hidden lg:table-cell", xl: "hidden xl:table-cell" } as const;

/** Simulates a short network fetch so loading states are visible and consistent. */
export function useSimulatedLoading(ms = 280, deps: unknown[] = []) {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => setLoading(false), ms);
    return () => clearTimeout(t);
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return loading;
}

export function LoadingRows({ rows = 6 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading records" className="space-y-3 p-5">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-10 w-full" />
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon: Icon = Inbox,
}: {
  title: string;
  description?: string | undefined;
  action?: ReactNode;
  icon?: LucideIcon;
}) {
  return (
    <div className="flex flex-col items-center px-5 py-14 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl icon-chip">
        <Icon className="h-5 w-5" strokeWidth={1.7} />
      </span>
      <p className="mt-4 text-sm font-medium">{title}</p>
      {description && <p className="mt-1 max-w-sm text-xs text-muted-foreground">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/**
 * Full-featured table: search, tabs, select filters, date range, sorting, pagination,
 * row selection with bulk actions, row action menus and CSV export of the filtered rows.
 */
export function DataTable<T extends { id: string }>({
  rows,
  columns,
  search,
  searchPlaceholder = "Search…",
  filters = [],
  tabs,
  date,
  rowActions,
  bulkActions,
  onRowClick,
  pageSize: initialPageSize = 10,
  exportName,
  toolbar,
  empty,
  initialSort,
  title,
  loading: loadingProp,
  compact = false,
}: {
  rows: T[];
  columns: Column<T>[];
  search?: (row: T) => string;
  searchPlaceholder?: string;
  filters?: FilterDef<T>[];
  tabs?: TabDef<T>[];
  /** Enables a from/to date filter on the returned ISO date. */
  date?: (row: T) => string;
  rowActions?: RowAction<T>[];
  bulkActions?: BulkAction<T>[];
  onRowClick?: (row: T) => void;
  pageSize?: number;
  exportName?: string;
  toolbar?: ReactNode;
  empty?: { title: string; description?: string; action?: ReactNode };
  initialSort?: { id: string; desc: boolean };
  title?: ReactNode;
  loading?: boolean;
  compact?: boolean;
}) {
  const simulated = useSimulatedLoading();
  const loading = loadingProp ?? simulated;
  const [q, setQ] = useState("");
  const [tab, setTab] = useState(tabs?.[0]?.value ?? "");
  const [filterValues, setFilterValues] = useState<Record<string, string>>({});
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sort, setSort] = useState<{ id: string; desc: boolean } | null>(initialSort ?? null);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [selected, setSelected] = useState<string[]>([]);

  const tabCounts = useMemo(() => Object.fromEntries((tabs ?? []).map((t) => [t.value, rows.filter(t.filter).length])), [rows, tabs]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const activeTab = tabs?.find((t) => t.value === tab);
    let list = rows.filter((row) => {
      if (activeTab && !activeTab.filter(row)) return false;
      if (needle && search && !search(row).toLowerCase().includes(needle)) return false;
      for (const f of filters) {
        const want = filterValues[f.id];
        if (!want) continue;
        const got = f.get(row);
        if (Array.isArray(got) ? !got.includes(want) : got !== want) return false;
      }
      if (date && (from || to)) {
        const d = date(row).slice(0, 10);
        if (!d) return false;
        if (from && d < from) return false;
        if (to && d > to) return false;
      }
      return true;
    });
    const col = sort && columns.find((c) => c.id === sort.id);
    if (col?.sort) {
      const get = col.sort;
      list = [...list].sort((a, b) => {
        const av = get(a),
          bv = get(b);
        const res = typeof av === "number" && typeof bv === "number" ? av - bv : String(av).localeCompare(String(bv));
        return sort!.desc ? -res : res;
      });
    }
    return list;
  }, [rows, q, tab, tabs, search, filters, filterValues, date, from, to, sort, columns]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages - 1);
  const visible = filtered.slice(current * pageSize, current * pageSize + pageSize);
  const selectedRows = filtered.filter((r) => selected.includes(r.id));
  const allOnPage = visible.length > 0 && visible.every((r) => selected.includes(r.id));
  const hasFilters = Boolean(q || from || to || Object.values(filterValues).some(Boolean));
  const reset = () => {
    setQ("");
    setFrom("");
    setTo("");
    setFilterValues({});
    setPage(0);
  };

  useEffect(() => {
    setSelected((s) => s.filter((id) => rows.some((r) => r.id === id)));
  }, [rows]);

  const doExport = () => {
    const data = filtered.map((row) =>
      Object.fromEntries(columns.map((c) => [c.header, c.csv ? c.csv(row) : c.sort ? c.sort(row) : textOf(c.cell(row))])),
    );
    exportCsv(exportName ?? "vylo-export", data);
  };

  const showSelect = Boolean(bulkActions?.length);
  return (
    <section className="min-w-0 rounded-2xl border border-border bg-card-premium">
      {title && <div className="border-b border-border px-5 py-4">{title}</div>}
      {tabs && tabs.length > 1 && (
        <div className="flex gap-1 relative overflow-x-auto border-b border-border px-3 pt-3" role="tablist">
          {tabs.map((t) => (
            <button
              key={t.value}
              role="tab"
              aria-selected={tab === t.value}
              onClick={() => {
                setTab(t.value);
                setPage(0);
              }}
              className={`relative flex h-10 shrink-0 items-center gap-2 rounded-t-lg px-3 text-sm transition-colors ${tab === t.value ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              {t.label}
              <span
                className={`rounded-full px-1.5 text-[10px] ${tab === t.value ? "bg-brand-2/20 text-foreground" : "bg-muted text-muted-foreground"}`}
              >
                {tabCounts[t.value] ?? 0}
              </span>
              {tab === t.value && <span className="absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-brand-gradient" />}
            </button>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-end gap-3 border-b border-border p-4">
        {search && (
          <SearchInput
            value={q}
            onChange={(v) => {
              setQ(v);
              setPage(0);
            }}
            placeholder={searchPlaceholder}
          />
        )}
        {filters.map((f) => (
          <select
            key={f.id}
            aria-label={f.label}
            value={filterValues[f.id] ?? ""}
            onChange={(e) => {
              setFilterValues((s) => ({ ...s, [f.id]: e.target.value }));
              setPage(0);
            }}
            className={`${inputCls} w-full capitalize sm:w-auto sm:min-w-36`}
          >
            <option value="" className="bg-popover">
              {allLabel(f.label)}
            </option>
            {f.options.map((o) => (
              <option key={o.value} value={o.value} className="bg-popover">
                {o.label}
              </option>
            ))}
          </select>
        ))}
        {date && (
          <div className="flex items-end gap-2">
            <label className="text-[11px] text-muted-foreground">
              From
              <input
                type="date"
                aria-label="From date"
                value={from}
                max={to || undefined}
                onChange={(e) => {
                  setFrom(e.target.value);
                  setPage(0);
                }}
                className={`${inputCls} mt-1 w-[9.5rem]`}
              />
            </label>
            <label className="text-[11px] text-muted-foreground">
              To
              <input
                type="date"
                aria-label="To date"
                value={to}
                min={from || undefined}
                onChange={(e) => {
                  setTo(e.target.value);
                  setPage(0);
                }}
                className={`${inputCls} mt-1 w-[9.5rem]`}
              />
            </label>
          </div>
        )}
        {hasFilters && (
          <Button variant="ghost" className="h-10" onClick={reset}>
            <FilterX />
            Clear
          </Button>
        )}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {toolbar}
          {exportName && (
            <Button variant="ghost" className={`${btnSoft} h-10`} onClick={doExport} disabled={!filtered.length}>
              <Download />
              Export CSV
            </Button>
          )}
        </div>
      </div>
      {showSelect && selectedRows.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b border-border bg-brand-2/10 px-4 py-2 text-sm">
          <span className="mr-2 font-medium">{selectedRows.length} selected</span>
          {bulkActions!.map((a) => (
            <Button
              key={a.label}
              size="sm"
              variant={a.destructive ? "destructive" : "ghost"}
              className={a.destructive ? "" : btnSoft + " h-8"}
              onClick={() => {
                a.onRun(selectedRows);
                setSelected([]);
              }}
            >
              {a.icon && <a.icon />}
              {a.label}
            </Button>
          ))}
          <Button size="sm" variant="ghost" onClick={() => setSelected([])}>
            Clear selection
          </Button>
        </div>
      )}
      {loading ? (
        <LoadingRows />
      ) : visible.length === 0 ? (
        <EmptyState
          title={hasFilters ? "No records match these filters" : (empty?.title ?? "Nothing here yet")}
          description={hasFilters ? "Try a different search term or clear the filters." : empty?.description}
          action={
            hasFilters ? (
              <Button variant="ghost" className={btnSoft} onClick={reset}>
                Clear filters
              </Button>
            ) : (
              empty?.action
            )
          }
        />
      ) : (
        <div className="relative overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                {showSelect && (
                  <th className="w-10 px-4">
                    <Checkbox
                      aria-label="Select all on page"
                      checked={allOnPage}
                      onCheckedChange={(c) =>
                        setSelected((s) =>
                          c ? [...new Set([...s, ...visible.map((r) => r.id)])] : s.filter((id) => !visible.some((r) => r.id === id)),
                        )
                      }
                    />
                  </th>
                )}
                {columns.map((c) => (
                  <th
                    key={c.id}
                    className={`h-11 whitespace-nowrap px-4 text-left align-middle text-xs font-medium uppercase tracking-wider text-muted-foreground ${c.hideBelow ? hideCls[c.hideBelow] : ""} ${c.align === "right" ? "text-right" : ""}`}
                  >
                    {c.sort ? (
                      <button
                        className={`inline-flex items-center gap-1 uppercase hover:text-foreground ${c.align === "right" ? "flex-row-reverse" : ""}`}
                        onClick={() => setSort((s) => (s?.id === c.id ? { id: c.id, desc: !s.desc } : { id: c.id, desc: false }))}
                      >
                        {c.header}
                        {sort?.id === c.id ? (
                          sort.desc ? (
                            <ArrowDown className="h-3 w-3" />
                          ) : (
                            <ArrowUp className="h-3 w-3" />
                          )
                        ) : (
                          <ArrowUpDown className="h-3 w-3 opacity-50" />
                        )}
                      </button>
                    ) : (
                      c.header
                    )}
                  </th>
                ))}
                {rowActions && (
                  <th className="w-12 px-4">
                    <span className="sr-only">Actions</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {visible.map((row) => (
                <tr
                  key={row.id}
                  className={`border-b border-border transition-colors last:border-0 hover:bg-foreground/[0.03] ${onRowClick ? "cursor-pointer" : ""} ${selected.includes(row.id) ? "bg-brand-2/5" : ""}`}
                  onClick={
                    onRowClick
                      ? (e) => {
                          if ((e.target as HTMLElement).closest("button,a,input,[role=checkbox],[role=switch],[role=menuitem]")) return;
                          onRowClick(row);
                        }
                      : undefined
                  }
                >
                  {showSelect && (
                    <td className="px-4" onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        aria-label={`Select ${row.id}`}
                        checked={selected.includes(row.id)}
                        onCheckedChange={(c) => setSelected((s) => (c ? [...s, row.id] : s.filter((id) => id !== row.id)))}
                      />
                    </td>
                  )}
                  {columns.map((c) => (
                    <td
                      key={c.id}
                      className={`px-4 ${compact ? "py-2" : "py-3"} align-middle ${c.hideBelow ? hideCls[c.hideBelow] : ""} ${c.align === "right" ? "text-right" : ""} ${c.className ?? ""}`}
                    >
                      {c.cell(row)}
                    </td>
                  ))}
                  {rowActions && (
                    <td className="px-2 py-2 text-right">
                      <RowMenu row={row} actions={rowActions} />
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 text-xs text-muted-foreground">
        <span>
          {filtered.length === 0
            ? "0 records"
            : `Showing ${current * pageSize + 1}–${Math.min(filtered.length, (current + 1) * pageSize)} of ${filtered.length}`}
          {filtered.length !== rows.length ? ` · ${rows.length} total` : ""}
        </span>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2">
            Rows
            <select
              aria-label="Rows per page"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(0);
              }}
              className={`${inputCls} h-8 w-[4.5rem]`}
            >
              {[10, 25, 50].map((n) => (
                <option key={n} value={n} className="bg-popover">
                  {n}
                </option>
              ))}
            </select>
          </label>
          <span className="tabular-nums">
            Page {current + 1} / {pages}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            aria-label="Previous page"
            disabled={current === 0}
            onClick={() => setPage(current - 1)}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            aria-label="Next page"
            disabled={current >= pages - 1}
            onClick={() => setPage(current + 1)}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
    </section>
  );
}

function RowMenu<T>({ row, actions }: { row: T; actions: RowAction<T>[] }) {
  const list = actions.filter((a) => !a.hidden?.(row));
  if (!list.length) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Row actions">
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44 border-border bg-popover">
        {list.map((a) => (
          <div key={a.label}>
            {a.separatorBefore && <DropdownMenuSeparator />}
            <DropdownMenuItem className={a.destructive ? "text-destructive focus:text-destructive" : ""} onSelect={() => a.onSelect(row)}>
              {a.icon && <a.icon className="h-4 w-4" />}
              {a.label}
            </DropdownMenuItem>
          </div>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function textOf(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join(" ");
  if (typeof node === "object" && "props" in node) return textOf((node.props as { children?: ReactNode }).children);
  return "";
}
