// Supabase connection for the VYLO backend.
//
// Values come from the Vite env (project root `.env`):
//   VITE_SUPABASE_URL=https://<project-ref>.supabase.co
//   VITE_SUPABASE_ANON_KEY=<public anon key>
//
// The anon key is public by design — access is enforced by per-role Row Level
// Security in `Global.SQL`. Never put the service_role key in a VITE_ variable.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = (import.meta.env["VITE_SUPABASE_URL"] as string | undefined)?.trim();
const anonKey = (import.meta.env["VITE_SUPABASE_ANON_KEY"] as string | undefined)?.trim();

/** True when both env values are present. Without them the app runs on demo data. */
export const supabaseConfigured = Boolean(url && anonKey);

export const supabase: SupabaseClient | null = supabaseConfigured
  ? createClient(url as string, anonKey as string, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      global: { headers: { "x-vylo-client": "web" } },
    })
  : null;

export function requireSupabase(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      "Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env and restart the dev server.",
    );
  }
  return supabase;
}
