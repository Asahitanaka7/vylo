import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  Cloud,
  Eye,
  Gauge,
  Keyboard,
  LayoutGrid,
  Music,
  Package,
  Palette,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Tag,
  Type,
  UserX,
  Wifi,
  ZoomIn,
  type LucideIcon,
} from "lucide-react";
import { Backdrop } from "@/components/vylo/Backdrop";
import { VyloLogo } from "@/components/vylo/Logo";
import { VyloButton } from "@/components/vylo/VyloButton";
import { KeybindBox, RangeSlider, Segmented, Swatches, Toggle } from "@/components/vylo/controls";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/mods")({
  head: () => ({
    meta: [
      { title: "VYLO Client — Mods Menu Redesign" },
      {
        name: "description",
        content: "Redesigned mods and settings menu for VYLO Client with cards, toggles and a live settings panel.",
      },
      { property: "og:title", content: "VYLO Client — Mods Menu Redesign" },
      {
        property: "og:description",
        content: "Redesigned mods and settings menu for VYLO Client with cards, toggles and a live settings panel.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ModsScreen,
});

type Category = "HUD" | "Visual" | "Utility" | "Client";
type Mod = { id: string; name: string; desc: string; cat: Category; icon: LucideIcon; on: boolean };

const initialMods: Mod[] = [
  { id: "keystrokes", name: "Keystrokes", desc: "Show WASD and mouse clicks", cat: "HUD", icon: Keyboard, on: true },
  { id: "music", name: "Music HUD", desc: "Now playing with album art", cat: "HUD", icon: Music, on: true },
  { id: "inventory", name: "Inventory HUD", desc: "Peek at your inventory", cat: "HUD", icon: Package, on: false },
  { id: "effects", name: "Effects HUD", desc: "Potion timers on screen", cat: "HUD", icon: Sparkles, on: true },
  { id: "watermark", name: "Watermark", desc: "VYLO badge with FPS", cat: "HUD", icon: Tag, on: true },
  { id: "zoom", name: "Zoom", desc: "Smooth scroll-to-zoom", cat: "Visual", icon: ZoomIn, on: true },
  { id: "sky", name: "Custom Sky", desc: "Sunset gradients and stars", cat: "Visual", icon: Cloud, on: false },
  { id: "hitfx", name: "Hit FX", desc: "Particles when you land a hit", cat: "Visual", icon: Eye, on: false },
  { id: "lyrics", name: "World Lyrics", desc: "Song lyrics in the sky", cat: "Visual", icon: Type, on: false },
  { id: "reconnect", name: "Auto Reconnect", desc: "Rejoin after a kick", cat: "Utility", icon: Wifi, on: true },
  { id: "namehider", name: "Name Hider", desc: "Hide your name for videos", cat: "Utility", icon: UserX, on: false },
  { id: "themes", name: "Themes", desc: "Colors for the whole client", cat: "Client", icon: Palette, on: true },
  { id: "perf", name: "Performance", desc: "Sodium, Iris and Lithium", cat: "Client", icon: Gauge, on: true },
];

const categories: { id: "All" | Category; icon: LucideIcon }[] = [
  { id: "All", icon: LayoutGrid },
  { id: "HUD", icon: Tag },
  { id: "Visual", icon: Eye },
  { id: "Utility", icon: Wifi },
  { id: "Client", icon: ShieldCheck },
];

function ModsScreen() {
  const [mods, setMods] = useState(initialMods);
  const [cat, setCat] = useState<"All" | Category>("All");
  const [filter, setFilter] = useState<"All" | "Enabled" | "Disabled">("All");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState("keystrokes");

  const [scale, setScale] = useState(100);
  const [opacity, setOpacity] = useState(80);
  const [style, setStyle] = useState("Glass");
  const [color, setColor] = useState(1);
  const [showCps, setShowCps] = useState(true);

  const visible = useMemo(
    () =>
      mods.filter(
        (m) =>
          (cat === "All" || m.cat === cat) &&
          (filter === "All" || (filter === "Enabled" ? m.on : !m.on)) &&
          m.name.toLowerCase().includes(query.toLowerCase()),
      ),
    [mods, cat, filter, query],
  );
  const selected = mods.find((m) => m.id === selectedId) ?? mods[0]!;
  const toggle = (id: string, v: boolean) =>
    setMods((ms) => ms.map((m) => (m.id === id ? { ...m, on: v } : m)));
  const SelIcon = selected.icon;

  return (
    <main className="relative grid h-full w-full place-items-center overflow-hidden p-8 text-foreground">
      <Backdrop dim />

      <div className="glass-strong relative z-10 flex h-full max-h-[820px] w-full max-w-[1320px] overflow-hidden rounded-3xl animate-fade-up">
        {/* Sidebar */}
        <aside className="flex w-60 shrink-0 flex-col border-r border-glass-border p-5">
          <VyloLogo />
          <div className="mt-6 flex items-center gap-2 rounded-xl border border-glass-border bg-muted/50 px-3 py-2.5">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search mods"
              className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>

          <p className="eyebrow mt-7 mb-2 px-2 text-[10px] text-muted-foreground">Categories</p>
          <nav className="flex flex-col gap-1">
            {categories.map((c) => {
              const count = c.id === "All" ? mods.length : mods.filter((m) => m.cat === c.id).length;
              const Icon = c.icon;
              const active = cat === c.id;
              return (
                <button
                  key={c.id}
                  onClick={() => setCat(c.id)}
                  className={cn(
                    "relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200",
                    active ? "bg-accent text-foreground" : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
                  )}
                >
                  {active && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-gradient-cta" />}
                  <Icon className={cn("h-4 w-4", active && "text-brand-2")} />
                  {c.id}
                  <span className="ml-auto font-mono text-[11px] text-muted-foreground">{count}</span>
                </button>
              );
            })}
          </nav>

          <div className="mt-auto rounded-2xl border border-glass-border bg-muted/40 p-4">
            <p className="eyebrow text-[10px] text-muted-foreground">Profile</p>
            <p className="mt-1 text-sm font-semibold">Default</p>
            <p className="text-xs text-muted-foreground">
              {mods.filter((m) => m.on).length} of {mods.length} mods on
            </p>
          </div>
        </aside>

        {/* Grid */}
        <section className="flex min-w-0 flex-1 flex-col p-7">
          <div className="flex items-end justify-between">
            <div>
              <p className="eyebrow text-gradient-brand">VYLO Mods</p>
              <h1 className="mt-1 text-4xl font-bold tracking-tight">{cat === "All" ? "All mods" : cat}</h1>
            </div>
            <div className="flex rounded-xl border border-glass-border bg-muted/60 p-1">
              {(["All", "Enabled", "Disabled"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={cn(
                    "rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all",
                    filter === f ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 grid flex-1 auto-rows-min grid-cols-3 gap-3 overflow-y-auto pr-1">
            {visible.map((m, i) => {
              const Icon = m.icon;
              const isSel = m.id === selected.id;
              return (
                <div
                  key={m.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedId(m.id)}
                  onKeyDown={(e) => e.key === "Enter" && setSelectedId(m.id)}
                  className={cn(
                    "group relative cursor-pointer rounded-2xl border border-glass-border bg-card/60 p-4 transition-all duration-200 ease-[var(--ease-out)] hover:-translate-y-0.5 hover:bg-accent/60 animate-fade-up",
                    isSel && "ring-gradient bg-accent/70",
                  )}
                  style={{ animationDelay: `${i * 25}ms` }}
                >
                  <div className="flex items-start justify-between">
                    <div
                      className={cn(
                        "grid h-11 w-11 place-items-center rounded-xl transition-all",
                        m.on ? "bg-gradient-cta shadow-glow" : "bg-muted",
                      )}
                    >
                      <Icon className={cn("h-5 w-5", m.on ? "text-primary-foreground" : "text-muted-foreground")} />
                    </div>
                    <Toggle checked={m.on} onChange={(v) => toggle(m.id, v)} label={`Toggle ${m.name}`} />
                  </div>
                  <h3 className="mt-4 font-semibold">{m.name}</h3>
                  <p className="mt-0.5 text-sm text-muted-foreground">{m.desc}</p>
                  <p className="eyebrow mt-3 text-[9px] text-muted-foreground/70">{m.cat}</p>
                </div>
              );
            })}
            {visible.length === 0 && (
              <p className="col-span-3 py-16 text-center text-sm text-muted-foreground">No mods match.</p>
            )}
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-glass-border pt-5">
            <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-4 w-4" /> Back to title
            </Link>
            <span className="text-xs text-muted-foreground">
              Right Shift opens this menu in-game
            </span>
          </div>
        </section>

        {/* Settings panel */}
        <aside key={selected.id} className="flex w-[340px] shrink-0 flex-col border-l border-glass-border bg-background/30 p-6 animate-fade-up">
          <div className="flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-gradient-brand">
              <SelIcon className="h-6 w-6 text-primary-foreground" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-lg font-semibold">{selected.name}</h2>
              <p className={cn("text-xs font-medium", selected.on ? "text-success" : "text-muted-foreground")}>
                {selected.on ? "Enabled" : "Disabled"}
              </p>
            </div>
            <Toggle checked={selected.on} onChange={(v) => toggle(selected.id, v)} label="Enable" />
          </div>
          <p className="mt-4 text-sm text-muted-foreground">{selected.desc}.</p>

          <div className="my-6 h-px bg-border" />

          <div className="flex flex-1 flex-col gap-6 overflow-y-auto">
            <RangeSlider label="Scale" value={scale} min={50} max={200} unit="%" onChange={setScale} />
            <RangeSlider label="Background opacity" value={opacity} min={0} max={100} unit="%" onChange={setOpacity} />
            <Segmented label="Style" options={["Glass", "Solid", "Minimal"]} value={style} onChange={setStyle} />
            <Swatches label="Accent color" value={color} onChange={setColor} />
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Show extra info</span>
              <Toggle checked={showCps} onChange={setShowCps} label="Show extra info" />
            </div>
            <KeybindBox label="Keybind" initial="None" />
          </div>

          <div className="mt-6 grid grid-cols-2 gap-2">
            <VyloButton
              variant="glass"
              size="md"
              className="justify-center"
              onClick={() => {
                setScale(100);
                setOpacity(80);
                setStyle("Glass");
                setColor(1);
                setShowCps(true);
              }}
            >
              <RotateCcw className="h-4 w-4" /> Reset
            </VyloButton>
            <VyloButton variant="cta" size="md" className="justify-center">
              Save
            </VyloButton>
          </div>
        </aside>
      </div>
    </main>
  );
}
