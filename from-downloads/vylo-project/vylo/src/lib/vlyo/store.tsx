// Central store for the VYLO admin panel, backed by Supabase.
// Pages read and write through `useDB` + `useActions`; every mutation is applied
// locally first (instant UI) and then written to Postgres, and is rolled back if
// the write fails. A connected project starts empty: the database is the only
// source of records, so nothing sample ever reaches the live site.
import { createContext, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import * as seed from "./seed";
import type * as T from "./types";
import { loadRemote, persistDiff } from "./persistence";
import { supabaseConfigured } from "./supabase";

export interface DB {
  users: T.VlyoUser[];
  subscriptions: T.Subscription[];
  plans: T.MembershipPlan[];
  orders: T.Order[];
  payments: T.Payment[];
  storeProducts: T.StoreProduct[];
  coupons: T.Coupon[];
  clientProducts: T.ClientProduct[];
  releases: T.Release[];
  features: T.Feature[];
  devices: T.Device[];
  servers: T.GameServer[];
  esportsModes: T.EsportsMode[];
  rankings: T.Ranking[];
  matchResults: T.MatchResult[];
  teams: T.Team[];
  tournaments: T.Tournament[];
  communities: T.Community[];
  socialReports: T.SocialReport[];
  cosmetics: T.Cosmetic[];
  modCases: T.ModCase[];
  bans: T.Ban[];
  appeals: T.Appeal[];
  tickets: T.Ticket[];
  sitePages: T.SitePage[];
  news: T.NewsPost[];
  changelog: T.ChangelogEntry[];
  roadmap: T.RoadmapItem[];
  faqs: T.Faq[];
  admins: T.AdminAccount[];
  invites: T.AdminInvite[];
  roles: T.Role[];
  auditLogs: T.AuditLog[];
  services: T.ServiceHealth[];
  alerts: T.SystemAlert[];
  maintenance: T.MaintenanceWindow[];
  savedReports: T.SavedReport[];
  notifications: T.AdminNotification[];
  dailyMetrics: T.DailyMetric[];
  homepage: T.HomepageConfig;
  settings: T.Settings;
  currentAdminId: string;
  intent: Intent | null;
}

/** Keys of DB that hold arrays of records with an `id`. */
export type CollectionKey = { [K in keyof DB]: DB[K] extends Array<{ id: string }> ? K : never }[keyof DB];
export type RecordOf<K extends CollectionKey> = DB[K][number];
export type SingletonKey = "homepage" | "settings";

/** Cross-page navigation intent (e.g. global search → open a record on its page). */
export interface Intent { module: string; id?: string; action?: "open" | "create"; nonce: number }

/** Which admin module each collection belongs to (used for audit logs + notifications). */
export const COLLECTION_MODULE: Record<CollectionKey, string> = {
  users: "users", subscriptions: "memberships", plans: "memberships", orders: "orders", payments: "payments", storeProducts: "store", coupons: "store",
  clientProducts: "client", releases: "releases", features: "features", devices: "devices", servers: "servers", esportsModes: "esports", rankings: "esports",
  matchResults: "esports", teams: "tournaments", tournaments: "tournaments", communities: "social", socialReports: "social", cosmetics: "cosmetics",
  modCases: "moderation", bans: "bans", appeals: "bans", tickets: "support", sitePages: "pages", news: "news", changelog: "changelog", roadmap: "changelog",
  faqs: "faq", admins: "admins", invites: "admins", roles: "roles", auditLogs: "audit", services: "status", alerts: "status", maintenance: "status",
  savedReports: "reports", notifications: "dashboard",
};

/** The signed-in staff member, injected as the "me" admin row. */
export interface CurrentStaff {
  id: string;
  name: string;
  email: string;
  roleId: string;
  title: string;
}

/**
 * Blank database used by the live app: no sample users, orders, content or
 * metrics. Only system role definitions ship as defaults because the
 * permissions matrix has to exist before anything can be managed.
 */
export function createEmptyDB(me?: CurrentStaff): DB {
  const clone = <V,>(v: V): V => structuredClone(v);
  const now = new Date().toISOString();
  return {
    users: [], subscriptions: [], plans: [], orders: [], payments: [], storeProducts: [], coupons: [], clientProducts: [],
    releases: [], features: [], devices: [], servers: [], esportsModes: [], rankings: [], matchResults: [], teams: [],
    tournaments: [], communities: [], socialReports: [], cosmetics: [], modCases: [], bans: [], appeals: [], tickets: [],
    sitePages: [], news: [], changelog: [], roadmap: [], faqs: [], invites: [], auditLogs: [], services: [], alerts: [],
    maintenance: [], savedReports: [], notifications: [], dailyMetrics: [],
    roles: [
      ...clone(seed.roles),
      {
        id: "role-viewer",
        name: "Viewer",
        description: "Read-only oversight of the dashboard, analytics, reports and system status.",
        system: true,
        color: 210,
        permissions: { dashboard: ["view"], analytics: ["view"], reports: ["view"], status: ["view"] },
      },
    ],
    admins: me
      ? [{ id: me.id, name: me.name, email: me.email, roleId: me.roleId, status: "active", twoFactor: false, lastActiveAt: now, createdAt: now, title: me.title }]
      : [],
    homepage: {
      headline: "",
      description: "",
      backgroundImage: "",
      liveWallpaperEnabled: true,
      liveWallpaperVideoUrl: "/media/cherry-leaves-1080p.mp4",
      primaryCta: { label: "", href: "" },
      secondaryCta: { label: "", href: "" },
      ecosystemCards: [],
      featuredProductIds: [],
      banners: [],
      newsCount: 0,
      sections: [],
    },
    settings: {
      siteName: "VYLO",
      supportEmail: "",
      timezone: "UTC",
      currency: "INR",
      language: "English",
      logoUrl: "",
      accentHue: 5,
      theme: "dark",
      compactTables: false,
      maintenanceMode: false,
      maintenanceMessage: "",
      registrationsOpen: true,
      requireEmailVerification: true,
      notifications: { newTicket: false, failedPayment: false, serverDown: false, newAppeal: false, weeklyDigest: false },
      emailTemplates: [],
      launcher: { forceUpdateBelow: "", telemetry: false, crashReports: false, cdnRegion: "" },
      sessionTimeoutMin: 60,
    },
    currentAdminId: me?.id ?? "",
    intent: null,
  };
}

/** Offline fixture: the demo dataset used by tests and by the no-backend preview. */
export function createInitialDB(): DB {
  const clone = <V,>(v: V): V => structuredClone(v);
  return {
    users: clone(seed.users), subscriptions: clone(seed.subscriptions), plans: clone(seed.plans), orders: clone(seed.orders), payments: clone(seed.payments),
    storeProducts: clone(seed.storeProducts), coupons: clone(seed.coupons), clientProducts: clone(seed.clientProducts), releases: clone(seed.releases),
    features: clone(seed.features), devices: clone(seed.devices), servers: clone(seed.servers), esportsModes: clone(seed.esportsModes), rankings: clone(seed.rankings),
    matchResults: clone(seed.matchResults), teams: clone(seed.teams), tournaments: clone(seed.tournaments), communities: clone(seed.communities),
    socialReports: clone(seed.socialReports), cosmetics: clone(seed.cosmetics), modCases: clone(seed.modCases), bans: clone(seed.bans), appeals: clone(seed.appeals),
    tickets: clone(seed.tickets), sitePages: clone(seed.sitePages), news: clone(seed.news), changelog: clone(seed.changelog), roadmap: clone(seed.roadmap),
    faqs: clone(seed.faqs), admins: clone(seed.admins), invites: clone(seed.invites), roles: clone(seed.roles), auditLogs: clone(seed.auditLogs),
    services: clone(seed.services), alerts: clone(seed.alerts), maintenance: clone(seed.maintenance), savedReports: clone(seed.savedReports),
    notifications: clone(seed.notifications), dailyMetrics: clone(seed.dailyMetrics), homepage: clone(seed.homepage), settings: clone(seed.settings),
    currentAdminId: seed.CURRENT_ADMIN_ID, intent: null,
  };
}

type Listener = () => void;
export interface Store {
  get: () => DB;
  set: (fn: (db: DB) => DB) => void;
  subscribe: (l: Listener) => () => void;
  /** Replace the snapshot without firing the persistence hook (hydration / rollback). */
  hydrate: (db: DB) => void;
}
export interface StoreHooks { onChange?: (prev: DB, next: DB) => void }

export function createStore(initial: DB = createInitialDB(), hooks: StoreHooks = {}): Store {
  let state = initial;
  const listeners = new Set<Listener>();
  const emit = () => listeners.forEach((l) => l());
  return {
    get: () => state,
    set: (fn) => {
      const prev = state;
      const next = fn(prev);
      if (next === prev) return;
      state = next;
      emit();
      hooks.onChange?.(prev, next);
    },
    hydrate: (db) => { state = db; emit(); },
    subscribe: (l) => { listeners.add(l); return () => listeners.delete(l); },
  };
}

// ── Backend sync status ────────────────────────────────────────────────────
export type SyncStatus = "loading" | "ready" | "error";
export interface SyncState {
  mode: "supabase" | "demo";
  status: SyncStatus;
  error: string | null;
  pending: number;
  lastSavedAt: string | null;
}
export interface SyncApi extends SyncState { retry: () => void }

const SyncContext = createContext<SyncApi | null>(null);
/** Backend connection state for banners / status pills. */
export function useSync(): SyncApi | null { return useContext(SyncContext); }

// Supabase rejects with plain PostgrestError objects (not Error instances).
const errorMessage = (e: unknown) => {
  if (e instanceof Error) return e.message;
  if (e && typeof e === "object" && "message" in e) {
    const { message, details, hint } = e as { message?: string; details?: string; hint?: string };
    return [message, details, hint].filter(Boolean).join(" — ") || "Unknown database error";
  }
  return String(e);
};

const StoreContext = createContext<Store | null>(null);

export function VlyoStoreProvider({ children, store, me }: { children: ReactNode; store?: Store; me?: CurrentStaff | undefined }) {
  const ref = useRef<Store | null>(store ?? null);
  const meRef = useRef<CurrentStaff | undefined>(me);
  meRef.current = me;
  const [sync, setSync] = useState<SyncState>(() => ({
    mode: supabaseConfigured ? "supabase" : "demo",
    status: supabaseConfigured ? "loading" : "ready",
    error: null,
    pending: 0,
    lastSavedAt: null,
  }));
  const [nonce, setNonce] = useState(0);

  if (!ref.current) {
    ref.current = store ?? createStore(supabaseConfigured ? createEmptyDB(meRef.current) : createInitialDB(), {
      // Persist after the optimistic update; roll back on failure so the panel
      // never claims a change that did not reach the database.
      onChange: (prev, next) => {
        if (!supabaseConfigured) return;
        setSync((s) => ({ ...s, pending: s.pending + 1 }));
        persistDiff(prev, next)
          .then(() => setSync((s) => ({ ...s, mode: "supabase", status: "ready", error: null, pending: Math.max(0, s.pending - 1), lastSavedAt: new Date().toISOString() })))
          .catch((err) => {
            ref.current?.hydrate(prev);
            setSync((s) => ({ ...s, status: "error", error: errorMessage(err), pending: Math.max(0, s.pending - 1) }));
          });
      },
    });
  }

  // Hydrate from Postgres. The database is authoritative: an empty project stays
  // empty until the staff create something.
  useEffect(() => {
    if (!supabaseConfigured) return;
    let cancelled = false;
    setSync((s) => ({ ...s, status: "loading", error: null }));
    (async () => {
      const remote = await loadRemote(createEmptyDB(meRef.current));
      if (cancelled) return;
      ref.current?.hydrate(remote);
      setSync({ mode: "supabase", status: "ready", error: null, pending: 0, lastSavedAt: new Date().toISOString() });
    })().catch((err) => {
      if (cancelled) return;
      setSync((s) => ({ ...s, mode: "supabase", status: "error", error: errorMessage(err), pending: 0 }));
    });
    return () => { cancelled = true; };
  }, [nonce]);

  const api = useMemo<SyncApi>(() => ({ ...sync, retry: () => setNonce((n) => n + 1) }), [sync]);

  return (
    <SyncContext.Provider value={api}>
      <StoreContext.Provider value={ref.current}>{children}</StoreContext.Provider>
    </SyncContext.Provider>
  );
}
function useStore(): Store {
  const s = useContext(StoreContext);
  if (!s) throw new Error("VYLO admin pages must render inside <VlyoStoreProvider>");
  return s;
}

/** Subscribe to (a slice of) the database. */
export function useDB(): DB;
export function useDB<S>(selector: (db: DB) => S): S;
export function useDB<S>(selector?: (db: DB) => S) {
  const store = useStore();
  // Subscribe to the immutable snapshot, then derive during render so selectors may freely
  // return new arrays/objects without breaking useSyncExternalStore's caching rules.
  const db = useSyncExternalStore(store.subscribe, store.get, store.get);
  return selector ? selector(db) : db;
}

let counter = 0;
export const newId = (prefix: string) => `${prefix}-${Date.now().toString(36).toUpperCase()}${(counter++).toString(36).toUpperCase()}`;
const labelOf = (rec: object): string => {
  const o = rec as Record<string, unknown>;
  return String(o["name"] ?? o["title"] ?? o["question"] ?? o["subject"] ?? o["version"] ?? o["code"] ?? o["email"] ?? o["id"] ?? "record");
};
const diff = (before: object, after: object) => {
  const b = before as Record<string, unknown>, a = after as Record<string, unknown>;
  const keys = Object.keys(a).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
  const pickKeys = (o: Record<string, unknown>) => JSON.stringify(Object.fromEntries(keys.map((k) => [k, o[k]])));
  return { keys, before: pickKeys(b), after: pickKeys(a) };
};

export interface MutationMeta { summary?: string; silent?: boolean; action?: T.AuditLog["action"] }

export function useActions() {
  const store = useStore();
  return useMemo(() => {
    const audit = (db: DB, entry: Omit<T.AuditLog, "id" | "at" | "ip" | "adminId">): DB => ({
      ...db,
      auditLogs: [{ ...entry, id: newId("LOG"), adminId: db.currentAdminId, at: new Date().toISOString(), ip: "127.0.0.1" }, ...db.auditLogs],
    });
    const api = {
      create<K extends CollectionKey>(key: K, record: RecordOf<K>, meta: MutationMeta = {}) {
        store.set((db) => {
          const next = { ...db, [key]: [record, ...(db[key] as RecordOf<K>[])] } as DB;
          if (meta.silent) return next;
          return audit(next, { action: meta.action ?? "create", module: COLLECTION_MODULE[key], recordId: record.id, recordLabel: labelOf(record), summary: meta.summary ?? `Created ${labelOf(record)}`, before: "", after: JSON.stringify(record).slice(0, 600) });
        });
        return record;
      },
      update<K extends CollectionKey>(key: K, id: string, patch: NoInfer<Partial<RecordOf<K>> | ((r: RecordOf<K>) => Partial<RecordOf<K>>)>, meta: MutationMeta = {}) {
        store.set((db) => {
          const list = db[key] as RecordOf<K>[];
          const current = list.find((r) => r.id === id);
          if (!current) return db;
          const p = typeof patch === "function" ? patch(current) : patch;
          const updated = { ...current, ...p } as RecordOf<K>;
          const next = { ...db, [key]: list.map((r) => (r.id === id ? updated : r)) } as DB;
          if (meta.silent) return next;
          const d = diff(current, updated);
          if (!d.keys.length) return next;
          return audit(next, { action: meta.action ?? (d.keys.includes("status") ? "status" : "update"), module: COLLECTION_MODULE[key], recordId: id, recordLabel: labelOf(updated), summary: meta.summary ?? `Updated ${d.keys.join(", ")}`, before: d.before, after: d.after });
        });
      },
      updateMany<K extends CollectionKey>(key: K, ids: string[], patch: Partial<RecordOf<K>>, meta: MutationMeta = {}) {
        store.set((db) => {
          const list = db[key] as RecordOf<K>[];
          const next = { ...db, [key]: list.map((r) => (ids.includes(r.id) ? { ...r, ...patch } : r)) } as DB;
          if (meta.silent || !ids.length) return next;
          return audit(next, { action: meta.action ?? "update", module: COLLECTION_MODULE[key], recordId: ids.join(", ").slice(0, 120), recordLabel: `${ids.length} records`, summary: meta.summary ?? `Bulk update of ${ids.length} records`, before: "", after: JSON.stringify(patch) });
        });
      },
      remove<K extends CollectionKey>(key: K, id: string, meta: MutationMeta = {}) {
        store.set((db) => {
          const list = db[key] as RecordOf<K>[];
          const current = list.find((r) => r.id === id);
          const next = { ...db, [key]: list.filter((r) => r.id !== id) } as DB;
          if (meta.silent || !current) return next;
          return audit(next, { action: "delete", module: COLLECTION_MODULE[key], recordId: id, recordLabel: labelOf(current), summary: meta.summary ?? `Deleted ${labelOf(current)}`, before: JSON.stringify(current).slice(0, 600), after: "" });
        });
      },
      removeMany<K extends CollectionKey>(key: K, ids: string[], meta: MutationMeta = {}) {
        store.set((db) => {
          const list = db[key] as RecordOf<K>[];
          const next = { ...db, [key]: list.filter((r) => !ids.includes(r.id)) } as DB;
          if (meta.silent || !ids.length) return next;
          return audit(next, { action: "delete", module: COLLECTION_MODULE[key], recordId: ids.join(", ").slice(0, 120), recordLabel: `${ids.length} records`, summary: meta.summary ?? `Deleted ${ids.length} records`, before: "", after: "" });
        });
      },
      /** Replace a whole collection (e.g. reordering). */
      replace<K extends CollectionKey>(key: K, rows: RecordOf<K>[], meta: MutationMeta = {}) {
        store.set((db) => {
          const next = { ...db, [key]: rows } as DB;
          if (meta.silent) return next;
          return audit(next, { action: meta.action ?? "update", module: COLLECTION_MODULE[key], recordId: key, recordLabel: key, summary: meta.summary ?? "Reordered records", before: "", after: "" });
        });
      },
      saveSingleton<K extends SingletonKey>(key: K, patch: Partial<DB[K]>, meta: MutationMeta = {}) {
        store.set((db) => {
          const updated = { ...db[key], ...patch };
          const next = { ...db, [key]: updated } as DB;
          if (meta.silent) return next;
          const d = diff(db[key], updated);
          return audit(next, { action: "update", module: key === "homepage" ? "homepage" : "settings", recordId: key, recordLabel: key === "homepage" ? "Homepage" : "Settings", summary: meta.summary ?? `Updated ${d.keys.join(", ") || key}`, before: d.before, after: d.after });
        });
      },
      /** Record an audit entry for an action that doesn't change a collection (exports, logins…). */
      log(entry: Omit<T.AuditLog, "id" | "at" | "ip" | "adminId">) { store.set((db) => audit(db, entry)); },
      notify(title: string, body: string, module: string) {
        store.set((db) => ({ ...db, notifications: [{ id: newId("NT"), title, body, module, at: new Date().toISOString(), read: false }, ...db.notifications] }));
      },
      markNotifications(ids: string[] | "all", read = true) {
        store.set((db) => ({ ...db, notifications: db.notifications.map((n) => (ids === "all" || ids.includes(n.id) ? { ...n, read } : n)) }));
      },
      clearNotifications() { store.set((db) => ({ ...db, notifications: [] })); },
      setIntent(intent: Omit<Intent, "nonce"> | null) { store.set((db) => ({ ...db, intent: intent ? { ...intent, nonce: Date.now() } : null })); },
      setCurrentAdmin(patch: Partial<T.AdminAccount>) {
        store.set((db) => ({ ...db, admins: db.admins.map((a) => (a.id === db.currentAdminId ? { ...a, ...patch } : a)) }));
      },
      /** Clear the workspace back to an empty database. */
      reset() { store.set(() => createEmptyDB()); },
      getState: () => store.get(),
    };
    return api;
  }, [store]);
}
export type Actions = ReturnType<typeof useActions>;
