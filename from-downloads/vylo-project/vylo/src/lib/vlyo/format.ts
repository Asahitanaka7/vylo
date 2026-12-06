import { NOW } from "./seed";

export const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
export const num = (n: number) => n.toLocaleString("en-IN");
export const compact = (n: number) =>
  n >= 1e7
    ? `${(n / 1e7).toFixed(2)} Cr`
    : n >= 1e5
      ? `${(n / 1e5).toFixed(1)} L`
      : n >= 1e3
        ? `${(n / 1e3).toFixed(1)}k`
        : String(Math.round(n));
export const pct = (n: number, digits = 1) => `${n.toFixed(digits)}%`;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** Deterministic date formatting (same output on server and browser). */
export const fmtDate = (iso: string) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};
export const fmtDateTime = (iso: string) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  // Display in IST (UTC+5:30) to match the VYLO timezone setting.
  const ist = new Date(d.getTime() + 330 * 60_000);
  return `${ist.getUTCDate()} ${MONTHS[ist.getUTCMonth()]} ${ist.getUTCFullYear()}, ${String(ist.getUTCHours()).padStart(2, "0")}:${String(ist.getUTCMinutes()).padStart(2, "0")}`;
};
export const shortDate = (iso: string) => {
  const d = new Date(iso);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
};
/** Relative time against the sample-data clock so SSR and client agree. */
export const ago = (iso: string) => {
  if (!iso) return "—";
  const diff = Math.max(NOW, Date.now()) - new Date(iso).getTime();
  const future = diff < 0;
  const s = Math.abs(diff) / 1000;
  const unit =
    s < 60
      ? "just now"
      : s < 3600
        ? `${Math.floor(s / 60)}m`
        : s < 86400
          ? `${Math.floor(s / 3600)}h`
          : s < 86400 * 30
            ? `${Math.floor(s / 86400)}d`
            : s < 86400 * 365
              ? `${Math.floor(s / 86400 / 30)}mo`
              : `${Math.floor(s / 86400 / 365)}y`;
  if (unit === "just now") return unit;
  return future ? `in ${unit}` : `${unit} ago`;
};
export const toInputDate = (iso: string) => (iso ? iso.slice(0, 10) : "");
export const fromInputDate = (v: string) => (v ? new Date(`${v}T09:00:00.000Z`).toISOString() : "");
export const nowIso = () => new Date().toISOString();
export const daysBetween = (a: string, b: string) => Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86_400_000);
export const titleCase = (s: string) => s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
/** Filter placeholder such as "All statuses" / "All categories" from a singular or plural label. */
export const allLabel = (label: string) => {
  const l = label
    .trim()
    .replace(/^all\s+/i, "")
    .toLowerCase();
  const plural = /(s|x|ch|sh)$/.test(l)
    ? l.endsWith("ss") || l.endsWith("us") || /(x|ch|sh)$/.test(l)
      ? `${l}es`
      : l
    : /[^aeiou]y$/.test(l)
      ? `${l.slice(0, -1)}ies`
      : `${l}s`;
  return `All ${plural}`;
};
