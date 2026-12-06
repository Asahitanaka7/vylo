// Supabase persistence for the VYLO admin store.
//
// Every mutation the admin panel makes is written to Postgres:
//   collections → public.vlyo_records (collection, id, data)
//   singletons  → public.vlyo_state   (key, data)
//
// Reads are chunked because PostgREST caps a response at 1000 rows.
import { requireSupabase, supabaseConfigured } from "./supabase";
import type { DB } from "./store";

const PAGE = 1000;

type Row = { id: string } & Record<string, unknown>;
const isList = (v: unknown): v is Row[] => Array.isArray(v);
const SINGLETONS = ["homepage", "settings"] as const;
type SingletonKey = (typeof SINGLETONS)[number];

/** Collection names present in the DB (everything that is an array of records). */
export function collectionKeys(db: DB): string[] {
  return Object.entries(db)
    .filter(([, v]) => isList(v))
    .map(([k]) => k);
}

async function fetchAllRows(table: string, select: string) {
  const sb = requireSupabase();
  const out: Record<string, unknown>[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await sb.from(table).select(select).range(from, from + PAGE - 1);
    if (error) throw error;
    const rows = (data ?? []) as unknown as Record<string, unknown>[];
    if (!rows.length) break;
    out.push(...rows);
    if (rows.length < PAGE) break;
  }
  return out;
}

/** Load every record + singleton, replacing the local snapshot entirely. */
export async function loadRemote(base: DB): Promise<DB> {
  const sb = requireSupabase();
  const [rows, state] = await Promise.all([
    fetchAllRows("vlyo_records", "collection,id,data"),
    fetchAllRows("vlyo_state", "key,data"),
  ]);

  const grouped = new Map<string, Row[]>();
  for (const r of rows) {
    const key = String(r["collection"]);
    const data = (r["data"] ?? {}) as Record<string, unknown>;
    const row: Row = { ...data, id: String(data["id"] ?? r["id"]) };
    const list = grouped.get(key) ?? [];
    list.push(row);
    grouped.set(key, list);
  }

  const next: DB = { ...base };
  for (const key of collectionKeys(base)) {
    // Roles are system definitions: keep the built-in defaults until the
    // workspace defines its own.
    if (key === "roles" && !grouped.get(key)?.length) continue;
    (next as unknown as Record<string, Row[]>)[key] = grouped.get(key) ?? [];
  }
  for (const s of SINGLETONS) {
    const found = state.find((x) => x["key"] === s);
    if (found?.["data"]) (next as unknown as Record<string, unknown>)[s] = found["data"];
  }

  // The admin identity is the signed-in Supabase user, never stored content.
  const me = base.admins;
  if (me.length) {
    next.admins = me;
    next.currentAdminId = base.currentAdminId;
  }
  next.intent = null;
  return next;
}

async function upsertRecords(collection: string, rows: Row[]) {
  if (!rows.length) return;
  const sb = requireSupabase();
  const deduped = new Map(rows.map((row) => [row.id, row]));
  const payload = [...deduped.values()].map((row) => ({ collection, id: row.id, data: row }));
  for (let i = 0; i < payload.length; i += 300) {
    const { error } = await sb
      .from("vlyo_records")
      .upsert(payload.slice(i, i + 300), { onConflict: "collection,id" });
    if (error) throw error;
  }
}

async function deleteRecords(collection: string, ids: string[]) {
  if (!ids.length) return;
  const sb = requireSupabase();
  const { error } = await sb.from("vlyo_records").delete().eq("collection", collection).in("id", ids);
  if (error) throw error;
}

async function saveState(key: SingletonKey, data: unknown) {
  const sb = requireSupabase();
  const { error } = await sb.from("vlyo_state").upsert({ key, data }, { onConflict: "key" });
  if (error) throw error;
}

/**
 * Diff two database snapshots and write only what changed, so a single admin
 * click costs one round-trip per touched collection instead of a full rewrite.
 */
export async function persistDiff(prev: DB, next: DB): Promise<void> {
  // Tests exercise the store in isolation and must never touch the network.
  if (!supabaseConfigured || import.meta.env.MODE === "test") return;

  const tasks: Promise<void>[] = [];

  for (const key of collectionKeys(next)) {
    const before = (prev as unknown as Record<string, Row[]>)[key] ?? [];
    const after = (next as unknown as Record<string, Row[]>)[key] ?? [];
    if (before === after) continue;

    const beforeMap = new Map(before.map((r) => [r.id, JSON.stringify(r)]));
    const afterIds = new Set(after.map((r) => r.id));
    const changed = after.filter((r) => beforeMap.get(r.id) !== JSON.stringify(r));
    const removed = before.filter((r) => !afterIds.has(r.id)).map((r) => r.id);

    if (changed.length) tasks.push(upsertRecords(key, changed));
    if (removed.length) tasks.push(deleteRecords(key, removed));
  }

  for (const key of SINGLETONS) {
    if (prev[key] !== next[key]) tasks.push(saveState(key, next[key]));
  }

  await Promise.all(tasks);
}
