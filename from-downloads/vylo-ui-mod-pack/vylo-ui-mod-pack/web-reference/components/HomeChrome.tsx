import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Boxes,
  ChevronRight,
  Coins,
  Globe,
  Power,
  Settings2,
  Shirt,
  ShoppingBag,
  User,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { VyloLogo, VyloMark } from "./Logo";
import { VyloButton, vyloButton } from "./VyloButton";

const navItems = [
  { label: "Home", active: true },
  { label: "Mods", to: "/mods" as const },
  { label: "Cosmetics" },
  { label: "Store" },
];

export const news = [
  { tag: "01 — UPDATE", title: "VYLO 4.0.1 is live", body: "New interface, faster menus and two themes." },
  { tag: "02 — EVENT", title: "Weekend cup", body: "Sign-ups close Friday. Top 3 win a cosmetic set." },
];

export function TopBar() {
  return (
    <header className="relative z-10 flex items-center justify-between px-10 pt-7">
      <VyloLogo version="v4.0.1" />

      <nav className="glass flex items-center gap-1 rounded-full p-1">
        {navItems.map((n) =>
          n.to ? (
            <Link
              key={n.label}
              to={n.to}
              className="rounded-full px-4 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {n.label}
            </Link>
          ) : (
            <button
              key={n.label}
              className={cn(
                "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
                n.active ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {n.label}
            </button>
          ),
        )}
      </nav>

      <div className="flex items-center gap-2.5">
        <div className="glass flex h-11 items-center gap-2 rounded-xl px-3.5 text-sm font-semibold">
          <Coins className="h-4 w-4 text-gold" />
          1,240
        </div>
        <div className="glass flex h-11 items-center gap-3 rounded-xl pl-1.5 pr-4">
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-brand">
            <User className="h-4 w-4 text-primary-foreground" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold">Asahitanaka</div>
            <div className="flex items-center gap-1.5 text-[11px] text-success">
              <span className="h-1.5 w-1.5 rounded-full bg-success animate-soft-pulse" /> Online
            </div>
          </div>
        </div>
        <VyloButton variant="icon" size="icon" aria-label="Options">
          <Settings2 className="h-[18px] w-[18px]" />
        </VyloButton>
        <VyloButton variant="icon" size="icon" aria-label="Quit game">
          <Power className="h-[18px] w-[18px]" />
        </VyloButton>
      </div>
    </header>
  );
}

export function MenuButtons({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <VyloButton variant="cta" size="xl" className="w-full">
        <User className="h-5 w-5" />
        Singleplayer
        <ArrowRight className="ml-auto h-5 w-5 transition-transform group-hover:translate-x-1" />
      </VyloButton>
      <VyloButton variant="glass" size="xl" className="w-full">
        <Users className="h-5 w-5 text-muted-foreground" />
        Multiplayer
        <ChevronRight className="ml-auto h-5 w-5 text-muted-foreground transition-transform group-hover:translate-x-1" />
      </VyloButton>
      <div className="grid grid-cols-3 gap-3">
        <Link to="/mods" className={cn(vyloButton({ variant: "glass", size: "lg" }), "justify-center")}>
          <Boxes className="h-[18px] w-[18px] text-brand-1" /> Mods
        </Link>
        <VyloButton variant="glass" size="lg" className="justify-center">
          <Shirt className="h-[18px] w-[18px] text-brand-2" /> Wardrobe
        </VyloButton>
        <VyloButton variant="glass" size="lg" className="justify-center">
          <ShoppingBag className="h-[18px] w-[18px] text-brand-3" /> Store
        </VyloButton>
      </div>
    </div>
  );
}

export function QuickJoin({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <div className={cn("glass flex items-center gap-4 rounded-2xl p-3 pr-4", className)} style={style}>
      <div className="grid h-11 w-11 place-items-center rounded-xl bg-muted">
        <Globe className="h-5 w-5 text-muted-foreground" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Last played</div>
        <div className="truncate text-sm font-semibold">play.vylo.gg</div>
      </div>
      <div className="flex items-center gap-1.5 font-mono text-xs text-success">
        <span className="h-1.5 w-1.5 rounded-full bg-success" /> 24ms
      </div>
      <VyloButton variant="cta" size="sm">
        Join
      </VyloButton>
    </div>
  );
}

export function NewsCard({
  item,
  highlight,
  className,
  style,
}: {
  item: (typeof news)[number];
  highlight?: boolean;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <article
      className={cn(
        "glass w-full rounded-2xl p-5 transition-all duration-300 hover:-translate-y-1",
        highlight && "ring-gradient",
        className,
      )}
      style={style}
    >
      <p className="eyebrow text-[10px] text-muted-foreground">{item.tag}</p>
      <h3 className="mt-2 text-xl font-semibold">{item.title}</h3>
      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{item.body}</p>
      <button className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-2">
        Read more <ChevronRight className="h-4 w-4" />
      </button>
    </article>
  );
}

export function StatusBar({ showPill = true }: { showPill?: boolean }) {
  return (
    <footer className="absolute inset-x-0 bottom-0 z-10 flex items-center justify-between px-10 pb-6 text-xs text-muted-foreground">
      <span className="font-mono">VYLO Client 4.0.1 · fabric-loader 0.19.5 · 1.21.11</span>
      {showPill && (
        <div className="glass flex items-center gap-3 rounded-full px-4 py-2">
          <VyloMark className="h-4 w-4 animate-float" />
          <span className="text-foreground">Ready</span>
          <span className="h-3 w-px bg-border" />
          <span>Sodium</span>
          <span>Iris</span>
          <span>Lithium</span>
        </div>
      )}
      <span>Not affiliated with Mojang or Microsoft.</span>
    </footer>
  );
}
