// Public website content — reads the published slices of the VYLO database.
//
// Anonymous visitors are limited by RLS to published content and the public
// homepage singleton, so this hook only asks for those. The homepage renders the
// built-in copy first and swaps in whatever the admins published, which keeps
// the page working when Supabase is slow or not configured.
import { useEffect, useState } from "react";
import { supabase, supabaseConfigured } from "./supabase";
import type { Faq, HomepageConfig, RoadmapItem } from "./types";

export interface PublicContent {
  faqs: Faq[];
  roadmap: RoadmapItem[];
  homepage: HomepageConfig | null;
}

let cache: PublicContent | null = null;
let fetchedAt = 0;
let inflight: Promise<PublicContent> | null = null;
const listeners = new Set<(content: PublicContent) => void>();

function publish(content: PublicContent) {
  cache = content;
  fetchedAt = Date.now();
  for (const listener of listeners) listener(content);
}

async function fetchPublicContent(): Promise<PublicContent> {
  if (!supabase) throw new Error("Supabase is not configured.");
  const [records, state] = await Promise.all([
    supabase.from("vlyo_records").select("collection,data").in("collection", ["faqs", "roadmap"]),
    supabase.from("vlyo_state").select("key,data").eq("key", "homepage"),
  ]);
  if (records.error) throw records.error;
  if (state.error) throw state.error;

  const rows = (records.data ?? []) as unknown as { collection: string; data: Record<string, unknown> }[];
  const pages = (state.data ?? []) as unknown as { key: string; data: Record<string, unknown> }[];

  const pick = (collection: string) =>
    rows.filter((row) => row["collection"] === collection).map((row) => row["data"]);
  const singleton = (key: string) => (pages.find((row) => row["key"] === key)?.["data"] ?? null) as never;

  return {
    faqs: (pick("faqs") as unknown as Faq[])
      .filter((faq) => faq && faq.published !== false)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    roadmap: (pick("roadmap") as unknown as RoadmapItem[]).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    homepage: singleton("homepage") as HomepageConfig | null,
  };
}

function load(force = false): Promise<PublicContent> {
  if (!force && cache) return Promise.resolve(cache);
  if (inflight) return inflight;
  inflight = fetchPublicContent()
    .then((content) => {
      publish(content);
      return content;
    })
    .catch(() => cache ?? { faqs: [], roadmap: [], homepage: null })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

/** Live published content; `null` until the first read resolves. */
export function usePublicContent(): PublicContent | null {
  const [content, setContent] = useState<PublicContent | null>(cache);

  useEffect(() => {
    if (!supabaseConfigured) return;
    let active = true;
    const listener = (next: PublicContent) => {
      if (active) setContent(next);
    };
    listeners.add(listener);
    if (cache) setContent(cache);
    else void load();

    // Re-read when the tab regains focus so admin edits show up without a reload.
    const onVisible = () => {
      if (document.visibilityState === "visible" && Date.now() - fetchedAt > 60_000) void load(true);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      active = false;
      listeners.delete(listener);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return content;
}
