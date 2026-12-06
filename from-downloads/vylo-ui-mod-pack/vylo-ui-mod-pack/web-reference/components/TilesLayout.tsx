import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Boxes,
  Clock,
  Coins,
  CornerDownLeft,
  Crown,
  Globe,
  Pickaxe,
  Shirt,
  ShoppingBag,
  Sparkles,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { NewsCard, news } from "./HomeChrome";
import { VyloButton, vyloButton } from "./VyloButton";

type Tile = {
  id: string;
  label: string;
  hint: string;
  icon: typeof Pickaxe;
  tint: "brand-1" | "brand-2" | "brand-3";
  to?: "/mods";
};

/** Order = keys 1–5 in game. */
export const tiles: Tile[] = [
  { id: "single", label: "Singleplayer", hint: "Cherry Base", icon: Pickaxe, tint: "brand-1" },
  { id: "multi", label: "Multiplayer", hint: "3 favourites", icon: Users, tint: "brand-2" },
  { id: "mods", label: "Mods", hint: "42 running", icon: Boxes, tint: "brand-3", to: "/mods" },
  { id: "wardrobe", label: "Wardrobe", hint: "Sakura cape", icon: Shirt, tint: "brand-2" },
  { id: "store", label: "Store", hint: "1,240 coins", icon: ShoppingBag, tint: "brand-1" },
];

const tintText = { "brand-1": "text-brand-1", "brand-2": "text-brand-2", "brand-3": "text-brand-3" } as const;

/** Layout C — "Tiles": one big row, arrow keys / hover pick, Enter opens. Details change with the focused tile. */
export function TilesLayout() {
  const [index, setIndex] = useState(0);
  const navigate = useNavigate();
  const tile = tiles[index]!;

  const open = useCallback(
    (i: number) => {
      const t = tiles[i];
      if (t?.to) navigate({ to: t.to });
    },
    [navigate],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setIndex((i) => (i + 1) % tiles.length);
      else if (e.key === "ArrowLeft") setIndex((i) => (i - 1 + tiles.length) % tiles.length);
      else if (e.key === "Enter") open(index);
      else if (/^[1-5]$/.test(e.key)) setIndex(Number(e.key) - 1);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, open]);

  return (
    <>
      {/* Detail panel — swaps with the focused tile */}
      <section key={tile.id} className="absolute left-16 top-[190px] z-10 w-[760px] animate-fade-up">
        <p className="eyebrow text-gradient-brand">
          {String(index + 1).padStart(2, "0")} / {String(tiles.length).padStart(2, "0")} · {tile.label}
        </p>
        <Detail id={tile.id} />
      </section>

      <aside className="absolute right-16 top-[190px] z-10 w-[380px] animate-fade-up" style={{ animationDelay: "120ms" }}>
        <div className="mb-3 flex items-center justify-between">
          <span className="eyebrow text-muted-foreground">What's new</span>
          <Sparkles className="h-4 w-4 text-brand-2" />
        </div>
        <NewsCard item={news[0]!} highlight />
      </aside>

      {/* Tile row */}
      <div className="absolute inset-x-16 bottom-[104px] z-10 flex items-end gap-4" role="listbox" aria-label="Main menu">
        {tiles.map((t, i) => {
          const active = i === index;
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              role="option"
              aria-selected={active}
              onMouseEnter={() => setIndex(i)}
              onFocus={() => setIndex(i)}
              onClick={() => (active ? open(i) : setIndex(i))}
              className={cn(
                "relative flex h-[260px] min-w-0 flex-col justify-between overflow-hidden rounded-3xl p-6 text-left transition-all duration-300 ease-[var(--ease-out)] animate-fade-up focus-visible:outline-none",
                active
                  ? "glass-strong ring-gradient flex-[1.7] shadow-glow -translate-y-3"
                  : "glass flex-1 opacity-80 hover:opacity-100",
              )}
              style={{ animationDelay: `${160 + i * 50}ms` }}
            >
              {active && <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-gradient-brand opacity-25 blur-3xl" />}
              <div className="flex items-start justify-between">
                <div
                  className={cn(
                    "grid place-items-center rounded-2xl transition-all duration-300",
                    active ? "h-16 w-16 bg-gradient-cta text-primary-foreground" : cn("h-12 w-12 bg-muted", tintText[t.tint]),
                  )}
                >
                  <Icon className={active ? "h-8 w-8" : "h-6 w-6"} />
                </div>
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-muted/80 font-mono text-xs text-muted-foreground">
                  {i + 1}
                </span>
              </div>
              <div>
                <div className={cn("font-bold transition-all duration-300", active ? "text-[32px] leading-tight" : "text-xl")}>
                  {t.label}
                </div>
                <div className="mt-1 text-sm text-muted-foreground">{t.hint}</div>
                {active && (
                  <div className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-brand-2">
                    Press <Key>Enter</Key> or click to open
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Controls hint */}
      <div className="absolute bottom-5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-5 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <Key><ArrowLeft className="h-3 w-3" /></Key>
          <Key><ArrowRight className="h-3 w-3" /></Key> Choose
        </span>
        <span className="flex items-center gap-1.5">
          <Key>
            <CornerDownLeft className="h-3 w-3" />
          </Key>
          Open
        </span>
        <span className="flex items-center gap-1.5">
          <Key>1</Key>–<Key>5</Key> Jump
        </span>
      </div>
    </>
  );
}

function Key({ children }: { children: ReactNode }) {
  return (
    <kbd className="glass inline-grid h-6 min-w-6 place-items-center rounded-md px-1.5 font-mono text-[11px] text-foreground">
      {children}
    </kbd>
  );
}

function Title({ children }: { children: ReactNode }) {
  return <h1 className="mt-3 text-[72px] font-bold leading-[0.95] tracking-tight">{children}</h1>;
}

function Lead({ children }: { children: ReactNode }) {
  return <p className="mt-4 max-w-xl text-lg text-muted-foreground">{children}</p>;
}

function Chip({ children }: { children: ReactNode }) {
  return <span className="glass inline-flex h-10 items-center gap-2 rounded-xl px-3.5 text-sm font-medium">{children}</span>;
}

function Detail({ id }: { id: string }) {
  switch (id) {
    case "single":
      return (
        <>
          <Title>
            Continue <span className="text-gradient-brand">Cherry Base</span>
          </Title>
          <Lead>Survival · Day 142 · last played 2 hours ago.</Lead>
          <div className="mt-6 flex gap-2">
            <Chip><Clock className="h-4 w-4 text-brand-1" /> 38h played</Chip>
            <Chip><Pickaxe className="h-4 w-4 text-brand-2" /> Hard</Chip>
          </div>
          <div className="mt-8 flex gap-3">
            <VyloButton variant="cta" size="xl">Continue <ArrowRight className="h-5 w-5" /></VyloButton>
            <VyloButton variant="glass" size="xl">All worlds</VyloButton>
          </div>
        </>
      );
    case "multi":
      return (
        <>
          <Title>
            Jump back <span className="text-gradient-brand">in</span>
          </Title>
          <Lead>Your favourite servers, one click away.</Lead>
          <div className="mt-6 flex flex-wrap gap-2">
            {[
              ["play.vylo.gg", "24ms"],
              ["hypixel.net", "61ms"],
              ["mc.cubecraft.net", "88ms"],
            ].map(([s, p]) => (
              <Chip key={s}>
                <Globe className="h-4 w-4 text-muted-foreground" /> {s}
                <span className="font-mono text-xs text-success">{p}</span>
              </Chip>
            ))}
          </div>
          <div className="mt-8 flex gap-3">
            <VyloButton variant="cta" size="xl">Join play.vylo.gg <ArrowRight className="h-5 w-5" /></VyloButton>
            <VyloButton variant="glass" size="xl">Server list</VyloButton>
          </div>
        </>
      );
    case "mods":
      return (
        <>
          <Title>
            <span className="text-gradient-brand">42</span> mods running
          </Title>
          <Lead>Turn HUDs and tweaks on or off, or load a preset.</Lead>
          <div className="mt-6 flex flex-wrap gap-2">
            {["Keystrokes", "Zoom", "FPS HUD", "Music HUD", "Armor HUD"].map((m) => (
              <Chip key={m}>
                <span className="h-2 w-2 rounded-full bg-success" /> {m}
              </Chip>
            ))}
          </div>
          <div className="mt-8 flex gap-3">
            <Link to="/mods" className={vyloButton({ variant: "cta", size: "xl" })}>
              Open mods <ArrowRight className="h-5 w-5" />
            </Link>
            <VyloButton variant="glass" size="xl">Presets</VyloButton>
          </div>
        </>
      );
    case "wardrobe":
      return (
        <>
          <Title>
            Your <span className="text-gradient-brand">look</span>
          </Title>
          <Lead>Sakura cape and Halo equipped. 12 cosmetics owned.</Lead>
          <div className="mt-6 flex gap-2">
            <Chip><Shirt className="h-4 w-4 text-brand-2" /> Sakura cape</Chip>
            <Chip><Crown className="h-4 w-4 text-gold" /> Halo</Chip>
          </div>
          <div className="mt-8 flex gap-3">
            <VyloButton variant="cta" size="xl">Open wardrobe <ArrowRight className="h-5 w-5" /></VyloButton>
          </div>
        </>
      );
    default:
      return (
        <>
          <Title>
            New: <span className="text-gradient-brand">Aurora wings</span>
          </Title>
          <Lead>Limited for 7 days. You have enough coins.</Lead>
          <div className="mt-6 flex gap-2">
            <Chip><Coins className="h-4 w-4 text-gold" /> 1,240 coins</Chip>
            <Chip><Sparkles className="h-4 w-4 text-brand-3" /> 900 coins</Chip>
          </div>
          <div className="mt-8 flex gap-3">
            <VyloButton variant="cta" size="xl">Open store <ArrowRight className="h-5 w-5" /></VyloButton>
            <VyloButton variant="glass" size="xl">Buy coins</VyloButton>
          </div>
        </>
      );
  }
}
