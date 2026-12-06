import { useState } from "react";
import { cn } from "@/lib/utils";

/** Pill toggle – maps to muon/parts/Toggle. */
export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!checked);
      }}
      className={cn(
        "relative h-6 w-11 shrink-0 rounded-full border transition-all duration-300 ease-[var(--ease-out)]",
        checked ? "border-transparent bg-gradient-cta shadow-glow" : "border-glass-border bg-muted",
      )}
    >
      <span
        className={cn(
          "absolute top-1/2 h-4 w-4 -translate-y-1/2 rounded-full bg-foreground transition-all duration-300 ease-[var(--ease-out)]",
          checked ? "left-[22px]" : "left-[3px] opacity-70",
        )}
      />
    </button>
  );
}

/** Slider – maps to muon/parts/Slider. */
export function RangeSlider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = "",
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <label className="block">
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-mono text-xs text-foreground">
          {value}
          {unit}
        </span>
      </div>
      <div className="relative h-6">
        <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-muted" />
        <div
          className="absolute left-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-gradient-cta"
          style={{ width: `${pct}%` }}
        />
        <div
          className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-brand-2 bg-foreground shadow-glow"
          style={{ left: `${pct}%` }}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="absolute inset-0 w-full cursor-pointer opacity-0"
        />
      </div>
    </label>
  );
}

/** Segmented mode picker – maps to muon/parts/Cycle. */
export function Segmented({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <div className="mb-2 text-sm text-muted-foreground">{label}</div>
      <div className="flex rounded-xl border border-glass-border bg-muted/60 p-1">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            onClick={() => onChange(o)}
            className={cn(
              "flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-200",
              value === o
                ? "bg-accent text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Keybind capture – maps to muon/parts/Keybind. */
export function KeybindBox({ label, initial }: { label: string; initial: string }) {
  const [key, setKey] = useState(initial);
  const [listening, setListening] = useState(false);
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-muted-foreground">{label}</span>
      <button
        type="button"
        onClick={() => setListening(true)}
        onKeyDown={(e) => {
          if (!listening) return;
          e.preventDefault();
          setKey(e.key === "Escape" ? "None" : e.key.length === 1 ? e.key.toUpperCase() : e.key);
          setListening(false);
        }}
        onBlur={() => setListening(false)}
        className={cn(
          "min-w-20 rounded-lg border px-3 py-1.5 font-mono text-xs transition-all",
          listening
            ? "border-brand-2 text-brand-2 animate-soft-pulse"
            : "border-glass-border bg-muted/60 text-foreground hover:border-foreground/25",
        )}
      >
        {listening ? "Press a key…" : key}
      </button>
    </div>
  );
}

/** Color swatches – maps to muon/parts/Swatch. */
export function Swatches({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (i: number) => void;
}) {
  const swatches = [
    "bg-brand-1",
    "bg-brand-2",
    "bg-brand-3",
    "bg-success",
    "bg-gold",
    "bg-foreground",
  ];
  return (
    <div>
      <div className="mb-2 text-sm text-muted-foreground">{label}</div>
      <div className="flex gap-2">
        {swatches.map((s, i) => (
          <button
            key={s}
            type="button"
            aria-label={`Color ${i + 1}`}
            onClick={() => onChange(i)}
            className={cn(
              "h-7 w-7 rounded-full transition-all duration-200",
              s,
              value === i
                ? "ring-2 ring-foreground ring-offset-2 ring-offset-background scale-110"
                : "opacity-70 hover:opacity-100",
            )}
          />
        ))}
      </div>
    </div>
  );
}
