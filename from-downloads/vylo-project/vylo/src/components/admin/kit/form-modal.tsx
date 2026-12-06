import { useEffect, useRef, useState, type ReactNode } from "react";
import { ImagePlus, X } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { btnPrimary, btnSoft, inputCls, textareaCls } from "../ui";

export type FieldType = "text" | "email" | "password" | "url" | "number" | "textarea" | "select" | "switch" | "date" | "datetime" | "tags" | "multiselect" | "image" | "color";
export interface FieldOption { value: string; label: string }
export interface FieldDef<V> {
  name: keyof V & string;
  label: string;
  type?: FieldType;
  options?: FieldOption[];
  required?: boolean;
  placeholder?: string;
  hint?: string;
  min?: number;
  max?: number;
  step?: number;
  /** 2 = full width in the two-column grid. */
  span?: 1 | 2;
  rows?: number;
  /** Return an error message to block saving. */
  validate?: (value: unknown, values: V) => string | null;
  /** Hide the field based on other values. */
  hidden?: (values: V) => boolean;
}

export const opts = (values: readonly string[], label: (v: string) => string = (v) => v.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase())): FieldOption[] => values.map((v) => ({ value: v, label: label(v) }));

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Schema-driven create/edit modal. Values are validated before `onSubmit` runs. */
export function FormModal<V extends object>({ open, onOpenChange, title, description, fields, initial, submitLabel = "Save", onSubmit, wide = false, children }: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description?: string;
  fields: FieldDef<V>[];
  initial: V;
  submitLabel?: string;
  /** Return a string to show an error and keep the modal open. */
  onSubmit: (values: V) => void | string;
  wide?: boolean;
  children?: (values: V, set: (patch: Partial<V>) => void) => ReactNode;
}) {
  const [values, setValues] = useState<V>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  // Callers build `initial` inline, so compare its content rather than its
  // identity: an identity check would reset the form on every keystroke.
  const initialRef = useRef(initial);
  initialRef.current = initial;
  const initialKey = JSON.stringify(initial);
  useEffect(() => {
    if (open) {
      setValues(initialRef.current);
      setErrors({});
    }
  }, [open, initialKey]);
  const rec = values as Record<string, unknown>;
  const set = (patch: Partial<V>) => setValues((v) => ({ ...v, ...patch }));
  const setField = (name: string, value: unknown) => { setValues((v) => ({ ...v, [name]: value })); setErrors((e) => { const n = { ...e }; delete n[name]; return n; }); };

  const submit = () => {
    const errs: Record<string, string> = {};
    for (const f of fields) {
      if (f.hidden?.(values)) continue;
      const v = rec[f.name];
      const empty = v === undefined || v === null || (typeof v === "string" && !v.trim()) || (Array.isArray(v) && v.length === 0);
      if (f.required && empty) { errs[f.name] = `${f.label} is required`; continue; }
      if (f.type === "email" && typeof v === "string" && v && !EMAIL.test(v)) errs[f.name] = "Enter a valid email address";
      if (f.type === "number" && typeof v === "number") {
        if (!Number.isFinite(v)) errs[f.name] = "Enter a number";
        else if (f.min !== undefined && v < f.min) errs[f.name] = `Must be at least ${f.min}`;
        else if (f.max !== undefined && v > f.max) errs[f.name] = `Must be at most ${f.max}`;
      }
      const custom = f.validate?.(v, values);
      if (custom) errs[f.name] = custom;
    }
    setErrors(errs);
    if (Object.keys(errs).length) { toast.error(Object.values(errs)[0]); return; }
    const result = onSubmit(values);
    if (typeof result === "string") { toast.error(result); return; }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={`max-h-[92vh] overflow-y-auto border-border bg-popover ${wide ? "sm:max-w-3xl" : "sm:max-w-xl"}`}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <form className="grid grid-cols-1 gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          {fields.filter((f) => !f.hidden?.(values)).map((f) => (
            <div key={f.name} className={`space-y-1.5 ${f.span === 2 || f.type === "textarea" || f.type === "multiselect" || f.type === "image" || f.type === "tags" ? "sm:col-span-2" : ""}`}>
              <label htmlFor={`f-${f.name}`} className="text-xs font-medium text-muted-foreground">{f.label}{f.required ? " *" : ""}</label>
              <FieldInput field={f} value={rec[f.name]} onChange={(v) => setField(f.name, v)} invalid={Boolean(errors[f.name])} />
              {errors[f.name] ? <p className="text-[11px] text-destructive">{errors[f.name]}</p> : f.hint ? <p className="text-[11px] text-muted-foreground/80">{f.hint}</p> : null}
            </div>
          ))}
          {children && <div className="sm:col-span-2">{children(values, set)}</div>}
          <button type="submit" className="hidden" aria-hidden tabIndex={-1} />
        </form>
        <DialogFooter className="gap-2">
          <Button type="button" variant="ghost" className={btnSoft} onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="button" variant="ghost" className={btnPrimary} onClick={submit}>{submitLabel}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function FieldInput<V>({ field: f, value, onChange, invalid }: { field: FieldDef<V>; value: unknown; onChange: (v: unknown) => void; invalid: boolean }) {
  const id = `f-${f.name}`;
  const cls = `${inputCls} ${invalid ? "border-destructive/60" : ""}`;
  switch (f.type ?? "text") {
    case "textarea":
      return <textarea id={id} rows={f.rows ?? 4} className={`${textareaCls} ${invalid ? "border-destructive/60" : ""}`} placeholder={f.placeholder} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />;
    case "select":
      return (
        <select id={id} className={cls} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)}>
          {!f.required && <option value="">—</option>}
          {f.options?.map((o) => <option key={o.value} value={o.value} className="bg-popover">{o.label}</option>)}
        </select>
      );
    case "switch":
      return <div className="flex h-10 items-center"><Switch id={id} checked={Boolean(value)} onCheckedChange={onChange} /></div>;
    case "number":
      return <input id={id} type="number" className={cls} min={f.min} max={f.max} step={f.step ?? "any"} placeholder={f.placeholder} value={Number.isFinite(value as number) ? String(value) : ""} onChange={(e) => onChange(e.target.value === "" ? Number.NaN : Number(e.target.value))} />;
    case "date":
      return <input id={id} type="date" className={cls} value={typeof value === "string" ? value.slice(0, 10) : ""} onChange={(e) => onChange(e.target.value ? new Date(`${e.target.value}T09:00:00.000Z`).toISOString() : "")} />;
    case "datetime":
      return <input id={id} type="datetime-local" className={cls} value={typeof value === "string" && value ? value.slice(0, 16) : ""} onChange={(e) => onChange(e.target.value ? new Date(`${e.target.value}:00.000Z`).toISOString() : "")} />;
    case "tags": {
      const list = Array.isArray(value) ? (value as string[]) : [];
      return <input id={id} className={cls} placeholder={f.placeholder ?? "Comma-separated"} defaultValue={list.join(", ")} onChange={(e) => onChange(e.target.value.split(",").map((s) => s.trim()).filter(Boolean))} />;
    }
    case "multiselect": {
      const list = Array.isArray(value) ? (value as string[]) : [];
      return (
        <div id={id} className="flex flex-wrap gap-2">
          {f.options?.map((o) => {
            const on = list.includes(o.value);
            return (
              <button type="button" key={o.value} aria-pressed={on} onClick={() => onChange(on ? list.filter((v) => v !== o.value) : [...list, o.value])}
                className={`h-8 rounded-lg border px-3 text-xs font-medium transition-colors ${on ? "border-brand-2/50 bg-brand-2/15 text-foreground" : "border-border bg-surface/60 text-muted-foreground hover:text-foreground"}`}>
                {o.label}
              </button>
            );
          })}
        </div>
      );
    }
    case "image": {
      const src = typeof value === "string" ? value : "";
      return (
        <div className="flex items-center gap-3">
          <div className="grid h-20 w-32 shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-surface-2">
            {src ? <img src={src} alt="Selected preview" className="h-full w-full object-cover" /> : <ImagePlus className="h-5 w-5 text-muted-foreground" />}
          </div>
          <div className="flex flex-wrap gap-2">
            <label className={`${btnSoft} h-9 cursor-pointer`}>
              Upload image
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                if (file.size > 4 * 1024 * 1024) { toast.error("Images must be under 4 MB"); return; }
                const reader = new FileReader();
                reader.onload = () => onChange(String(reader.result));
                reader.readAsDataURL(file);
              }} />
            </label>
            {src && <Button type="button" variant="ghost" size="sm" onClick={() => onChange("")}><X />Remove</Button>}
          </div>
        </div>
      );
    }
    case "color":
      return (
        <div className="flex items-center gap-3">
          <input id={id} type="range" min={0} max={359} className="w-full accent-[var(--brand-2)]" value={Number(value ?? 0)} onChange={(e) => onChange(Number(e.target.value))} />
          <span className="h-8 w-8 shrink-0 rounded-lg border border-border" style={{ background: `oklch(0.7 0.2 ${Number(value ?? 0)})` }} />
        </div>
      );
    default:
      return <input id={id} type={f.type === "email" ? "email" : f.type === "url" ? "url" : f.type === "password" ? "password" : "text"} autoComplete={f.type === "password" ? "new-password" : undefined} className={cls} placeholder={f.placeholder} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />;
  }
}
