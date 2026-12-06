import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight, Check, Box, Rocket, MessagesSquare, Globe2, Trophy, ShoppingBag, Gauge, LayoutGrid,
  Crosshair, Palette, Package, Sparkles, ShieldCheck, Zap, Globe,
} from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { BrandIcon, type BrandName } from "@/components/brand-icons";
import { BrandLogo } from "@/components/logo";
import { PixelIcon, type PixelIconName } from "@/components/pixel-icons";
import { usePublicContent } from "@/lib/vlyo/public-content";
import { supabaseConfigured } from "@/lib/vlyo/supabase";
import { DEFAULT_WALLPAPER_VIDEO, safeWallpaperVideoUrl } from "@/lib/vlyo/wallpaper";
import cabinImg from "@/assets/minecraft/tile_torchlight_cabin.jpg";
import jungleImg from "@/assets/minecraft/tile_jungle_clearing.jpg";
import castleImg from "@/assets/minecraft/tile_twilight_castle.jpg";
import skyImg from "@/assets/minecraft/tile_sky_islands.jpg";
import esportsImg from "@/assets/minecraft/esports_arena_duel.jpg";
import smpImg from "@/assets/minecraft/smp_lakeside_town.jpg";
import socialImg from "@/assets/minecraft/social_campfire_night.jpg";
import meadowImg from "@/assets/minecraft/launcher_meadow_base.jpg";
import redstoneImg from "@/assets/minecraft/launcher_redstone_lab.jpg";
import portalImg from "@/assets/minecraft/launcher_nether_portal.jpg";
import snowImg from "@/assets/minecraft/launcher_snow_peaks.jpg";
import beaconImg from "@/assets/minecraft/cta_beacon_night.jpg";

// Homepage with Minecraft scene imagery. The previous design is kept at /classic.
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "VYLO — Beyond the Game" },
      { name: "description", content: "VYLO is one connected platform for play, creation, competition and community." },
      { property: "og:title", content: "VYLO — Beyond the Game" },
      { property: "og:description", content: "One ecosystem. Endless possibilities." },
    ],
  }),
  component: Index,
});

const btnPrimary =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full btn-brand px-6 text-sm font-medium active:scale-[.98]";
const btnGhost =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full btn-soft px-6 text-sm font-medium";

function Head({ eyebrow, title, sub, center }: { eyebrow: string; title: React.ReactNode; sub?: string; center?: boolean }) {
  return (
    <div className={`reveal mb-10 max-w-2xl md:mb-14 ${center ? "mx-auto text-center" : ""}`}>
      <p className="inline-block text-sm font-semibold uppercase tracking-[0.18em] text-brand-gradient">{eyebrow}</p>
      <h2 className="mt-3 text-4xl font-semibold leading-[1.05] md:text-6xl">{title}</h2>
      {sub && <p className="mt-5 text-lg text-muted-foreground">{sub}</p>}
    </div>
  );
}

function Hero() {
  const content = usePublicContent();
  const home = content?.homepage;
  const wallpaperVideoUrl =
    home?.liveWallpaperVideoUrl === undefined
      ? DEFAULT_WALLPAPER_VIDEO
      : safeWallpaperVideoUrl(home.liveWallpaperVideoUrl);
  const wallpaperEnabled = home?.liveWallpaperEnabled ?? true;
  const primary = home?.primaryCta?.label ? home.primaryCta : { label: "Download VYLO", href: "/download" };
  const secondary = home?.secondaryCta?.label ? home.secondaryCta : { label: "Explore the ecosystem", href: "#ecosystem" };
  return (
    <section className="relative overflow-hidden pb-20 pt-32 md:pb-24 md:pt-40">
      <LiveWallpaper enabled={wallpaperEnabled} videoUrl={wallpaperVideoUrl} />
      <div className="pointer-events-none absolute inset-x-0 top-[55%] h-[700px] bg-aurora blur-3xl opacity-40 animate-blob" />
      <div className="relative mx-auto max-w-5xl px-6 text-center">
        <div className="animate-rise relative mx-auto mb-10 w-fit">
          <div className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-aurora opacity-40 blur-3xl" />
          <div className="relative transition-transform duration-500 hover:scale-105">
            <BrandLogo size="xl" />
          </div>
        </div>
        <a href="#launchers" className="animate-rise mx-auto inline-flex items-center gap-2 rounded-full glass px-1.5 py-1.5 pr-4 text-sm">
          <span className="rounded-full bg-brand-gradient px-2.5 py-0.5 text-xs font-medium text-primary-foreground">New</span>
          VYLO Launcher is now available <ArrowRight className="h-3.5 w-3.5" />
        </a>
        <h1 className="animate-rise drop-scene mt-8 text-[3.25rem] font-semibold leading-[0.95] sm:text-6xl md:text-[7.5rem]" style={{ animationDelay: "100ms" }}>
          Beyond <span className="text-brand-gradient">the game.</span>
        </h1>
        <p className="animate-rise text-scene mx-auto mt-7 max-w-xl text-lg text-foreground/85 md:text-xl" style={{ animationDelay: "200ms" }}>
          {home?.description || "One ecosystem for playing, creating, competing and connecting — tied together by a single identity."}
        </p>
        <div className="animate-rise mt-10 flex flex-col justify-center gap-3 sm:flex-row" style={{ animationDelay: "300ms" }}>
          <a href={primary.href || "/download"} className={btnPrimary}>{primary.label} <ArrowRight className="h-4 w-4" /></a>
          <a href={secondary.href} className={btnGhost}>{secondary.label}</a>
        </div>
        <div className="animate-rise text-scene mt-10 flex items-center justify-center gap-5 text-foreground/80" style={{ animationDelay: "380ms" }}>
          <span className="text-xs uppercase tracking-[0.18em]">Available on</span>
          {(["windows", "apple", "linux"] as BrandName[]).map((b) => (
            <BrandIcon key={b} name={b} className="h-5 w-5 transition hover:text-foreground" />
          ))}
          <span className="inline-flex items-center gap-1.5 text-foreground/60" title="Android Launcher — coming soon">
            <BrandIcon name="android" className="h-5 w-5" />
            <span className="rounded-full border border-border px-1.5 py-px text-[10px] uppercase tracking-wider">Soon</span>
          </span>
        </div>
        <AppWindow />
      </div>
    </section>
  );
}

function AppWindow() {
  return (
    <div className="animate-rise relative mx-auto mt-20 max-w-5xl" style={{ animationDelay: "450ms" }}>
      <div className="absolute -inset-px rounded-[28px] bg-brand-gradient opacity-40 blur-2xl" />
      <div className="relative overflow-hidden rounded-3xl glass text-left">
        <div className="flex items-center gap-2 border-b border-border px-5 py-3.5">
          <span className="h-3 w-3 rounded-full bg-destructive/80" />
          <span className="h-3 w-3 rounded-full bg-chart-3/80" />
          <span className="h-3 w-3 rounded-full bg-chart-2/80" />
          <span className="ml-4 text-xs text-muted-foreground">VYLO Launcher</span>
        </div>
        <div className="grid md:grid-cols-[200px_1fr]">
          <aside className="hidden border-r border-border p-4 md:block">
            {["Home", "Library", "Profiles", "Social", "Esports", "Store"].map((x, i) => (
              <div key={x} className={`mb-1 rounded-lg px-3 py-2 text-sm ${i === 0 ? "icon-chip" : "text-muted-foreground"}`}>{x}</div>
            ))}
          </aside>
          <div className="p-6">
            <div className="relative overflow-hidden rounded-2xl border border-border p-8">
              <img src={meadowImg} alt="" width={1280} height={720} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
              <div className="absolute inset-0 bg-tile-shade" />
              <div className="relative text-scene">
                <p className="text-xs text-foreground/80">Profile · Default</p>
                <p className="mt-2 text-3xl font-semibold">Ready to play</p>
                <Link to="/download" className="mt-6 inline-flex rounded-full btn-brand px-6 py-2.5 text-sm font-medium">Launch</Link>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-4">
              {[["Versions", "12"], ["Mods", "48"], ["Profiles", "3"]].map(([k, v]) => (
                <div key={k} className="rounded-2xl border border-border p-4">
                  <p className="text-xs text-muted-foreground">{k}</p>
                  <p className="mt-1 text-2xl font-semibold">{v}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const embers = [
  { l: "8%", b: "18%", d: "0s", s: 6 }, { l: "18%", b: "8%", d: "2.4s", s: 4 }, { l: "31%", b: "22%", d: "5.1s", s: 5 },
  { l: "46%", b: "12%", d: "1.2s", s: 3 }, { l: "58%", b: "26%", d: "3.8s", s: 6 }, { l: "69%", b: "10%", d: "6.3s", s: 4 },
  { l: "80%", b: "20%", d: "0.7s", s: 5 }, { l: "91%", b: "14%", d: "4.4s", s: 3 }, { l: "38%", b: "4%", d: "7.2s", s: 4 },
  { l: "74%", b: "32%", d: "2.9s", s: 3 },
];

/**
 * Full-bleed live wallpaper: the looping cherry-blossom video over an instant
 * blossom-tone backdrop. The video mounts after the first paint so it never
 * competes with text rendering on phones, respects reduced-motion / save-data /
 * 2G visitors (who keep the backdrop), and pauses itself while off-screen.
 */
function LiveWallpaper({ enabled, videoUrl }: { enabled: boolean; videoUrl: string | null }) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [showVideo, setShowVideo] = useState(false);
  const [videoReady, setVideoReady] = useState(false);

  useEffect(() => {
    setShowVideo(false);
    setVideoReady(false);
    if (!enabled || !videoUrl) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const conn = (navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    }).connection;
    const slowNetwork = /(^|-)2g$/.test(conn?.effectiveType ?? "");
    if (reduceMotion || conn?.saveData || slowNetwork) return;

    // Wait for an idle slot so the video never competes with the first paint on phones.
    const start = () => setShowVideo(true);
    const idle = (window as Window & { requestIdleCallback?: typeof requestIdleCallback }).requestIdleCallback;
    if (typeof idle === "function") {
      const id = idle(start, { timeout: 1200 });
      return () => (window as Window & { cancelIdleCallback?: typeof cancelIdleCallback }).cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(start, 400);
    return () => window.clearTimeout(timer);
  }, [enabled, videoUrl]);

  // Stop decoding off-screen, and keep a paused video paused on battery/CPU savings.
  useEffect(() => {
    const el = videoRef.current;
    const host = wrapRef.current;
    if (!el || !host || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (entry.isIntersecting) void el.play().catch(() => {});
        else el.pause();
      },
      { threshold: 0.01 },
    );
    io.observe(host);
    return () => io.disconnect();
  }, [showVideo]);

  return (
    <div ref={wrapRef} className="mask-fade-b pointer-events-none absolute inset-0 overflow-hidden bg-background" aria-hidden>
      {/* Instant-paint backdrop in blossom tones: the fallback when the video is skipped or still loading. */}
      <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_0%,#f7c6da_0%,#b96a92_28%,#3c2242_58%,#120e1c_100%)]" />
      {showVideo && (
        <video
          ref={videoRef}
          className={`absolute inset-0 h-full w-full object-cover object-[center_45%] transition-opacity duration-1000 ${videoReady ? "opacity-100" : "opacity-0"}`}
          src={videoUrl ?? undefined}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          disablePictureInPicture
          tabIndex={-1}
          onCanPlay={() => setVideoReady(true)}
          onError={() => setVideoReady(false)}
        />
      )}
      <div className="absolute inset-0 bg-scene-vignette" />
      <div className="absolute inset-0 bg-scene-fade" />
      {/* Portrait phones crop the 16:9 frame hard, so add a touch more scrim for legibility. */}
      <div className="absolute inset-0 bg-background/25 sm:hidden" />
      {embers.map((e, i) => (
        <span key={i} className="ember-dot animate-ember absolute" style={{ left: e.l, bottom: e.b, width: e.s * 2, height: e.s * 2, animationDelay: e.d }} />
      ))}
    </div>
  );
}

type Tile = {
  img: string; w: number; h: number; icon: PixelIconName; kicker: string; name: string; sub: string;
  chip: string; cta: string; hot?: boolean; elite?: boolean; soon?: boolean; brands?: BrandName[]; f?: string[];
};

// Each picture appears once on the page — keep tile images distinct from the hero, platforms and CTA.
const clientTiles: Tile[] = [
  { img: jungleImg, w: 1024, h: 1024, icon: "zap", kicker: "VYLO Client", name: "Lite", sub: "For players", chip: "Free", cta: "Get Lite",
    f: ["Launcher access", "Microsoft sign‑in", "Mods & modpacks", "Global SMP access"] },
  { img: skyImg, w: 1024, h: 1024, icon: "brush", kicker: "VYLO Client", name: "Studio", sub: "For creators", chip: "Free", cta: "Get Studio",
    f: ["Everything in Lite", "Advanced HUD editor", "Custom themes", "Presets & creator tools"] },
  { img: castleImg, w: 1024, h: 1024, icon: "shield", kicker: "VYLO Client", name: "Private", sub: "For enthusiasts", chip: "₹349 / mo", cta: "Get Private", hot: true,
    f: ["Everything in Studio", "Private Edition for Windows", "Premium HUD & themes", "Cloud sync (planned)"] },
  { img: cabinImg, w: 1024, h: 1024, icon: "crown", kicker: "VYLO Client", name: "Private+", sub: "For the elite", chip: "₹799 / mo", cta: "Get Private+", elite: true,
    f: ["Everything in Private", "Animated ELITE identity", "Exclusive badges & themes", "Priority support & early access"] },
];

const launcherTiles: Tile[] = [
  { img: redstoneImg, w: 1280, h: 960, icon: "coffee", kicker: "For modded setups", name: "Client JAR", sub: "Fabric · Forge · NeoForge · 1.8.9", chip: "Available", cta: "Download JAR", brands: ["modrinth", "curseforge"] },
  { img: portalImg, w: 1280, h: 960, icon: "monitor", kicker: "Full experience", name: "PC Launcher", sub: "Microsoft sign-in, profiles, mods & modpacks", chip: "Available", cta: "Download for PC", brands: ["windows", "apple", "linux"] },
  { img: snowImg, w: 1280, h: 960, icon: "smartphone", kicker: "Play on the go", name: "Android Launcher", sub: "Minecraft Java Edition with VYLO on mobile", chip: "Coming soon", cta: "See details", soon: true, brands: ["android"] },
];

function ProductTile({ t, tall }: { t: Tile; tall?: boolean }) {
  const size = t.f
    ? "py-12 sm:min-h-[34rem] sm:py-10"
    : tall ? "py-12 md:py-0 md:aspect-[16/11]" : "py-10 sm:py-0 sm:aspect-square";
  return (
    <Link to="/download" className={`group relative overflow-hidden ${size}`} aria-label={`${t.cta} — ${t.name}`}>
      <img src={t.img} alt="" width={t.w} height={t.h} loading="lazy" className="absolute inset-0 h-full w-full scale-110 object-cover blur-[2px] transition duration-700 group-hover:scale-100 group-hover:blur-0" />
      <div className="absolute inset-0 bg-tile-shade transition-opacity duration-700 group-hover:opacity-70" />
      {(t.hot || t.elite) && <div className="pointer-events-none absolute -bottom-24 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full bg-aurora opacity-40 blur-3xl transition-opacity duration-700 group-hover:opacity-70" />}
      {t.hot && <span className="absolute right-4 top-4 rounded-full bg-brand-gradient px-2.5 py-0.5 text-[11px] font-medium text-primary-foreground">Popular</span>}
      <div className="text-scene relative flex h-full flex-col items-center justify-center px-5 text-center">
        <span className="grid h-12 w-12 place-items-center rounded-[14px] glass transition-transform duration-500 group-hover:-translate-y-1 group-hover:scale-110">
          <PixelIcon name={t.icon} className="h-6 w-6" />
        </span>
        <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.22em] text-foreground/85">{t.kicker}</p>
        <h3 className={`mt-2 font-semibold leading-none ${tall ? "text-4xl xl:text-5xl" : "text-4xl md:text-5xl xl:text-6xl"}`}>
          {t.name.endsWith("+") ? <>{t.name.slice(0, -1)}<span className="text-brand-gradient">+</span></> : t.name}
        </h3>
        <p className="mt-3 text-sm text-foreground/80">{t.sub}</p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <span className={`rounded-full px-3 py-1 text-xs font-medium ${t.hot || t.elite ? "bg-brand-gradient text-primary-foreground" : "glass"} ${t.soon ? "text-muted-foreground" : ""}`}>{t.chip}</span>
          {t.brands?.map((b) => (
            <span key={b} className="grid h-7 w-7 place-items-center rounded-full glass"><BrandIcon name={b} className="h-3.5 w-3.5" /></span>
          ))}
        </div>
        {t.f && (
          <ul className="mx-auto mt-6 w-fit space-y-2 text-left text-[13px]">
            {t.f.map((x) => (
              <li key={x} className={`flex gap-2 ${/planned/.test(x) ? "text-foreground/60" : "text-foreground/90"}`}>
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2.25} /> {x}
              </li>
            ))}
          </ul>
        )}
        <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium opacity-0 transition-all duration-500 group-hover:gap-2.5 group-hover:opacity-100 max-md:opacity-100">
          {t.cta} <PixelIcon name="arrow-right" className="h-4 w-4" />
        </span>
      </div>
    </Link>
  );
}

function StripHead({ eyebrow, title, link }: { eyebrow: string; title: string; link: React.ReactNode }) {
  return (
    <div className="reveal mb-4 flex items-end justify-between gap-4 px-1">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-gradient">{eyebrow}</p>
        <h2 className="mt-1 text-2xl font-semibold md:text-3xl">{title}</h2>
      </div>
      {link}
    </div>
  );
}

/** Launchers & clients showcase — the single place editions (with prices) and downloads appear on the homepage. */
function SceneTiles() {
  const more = "inline-flex shrink-0 items-center gap-1.5 text-sm text-muted-foreground transition hover:gap-2.5 hover:text-foreground";
  return (
    <section id="launchers" className="relative mx-auto -mt-6 max-w-7xl scroll-mt-32 space-y-14 px-6 pb-16">
      <div id="client" className="scroll-mt-32">
        <StripHead eyebrow="Clients" title="Pick your edition." link={<a href="#features" className={more}>All features <ArrowRight className="h-4 w-4" /></a>} />
        <div className="reveal grid overflow-hidden rounded-[2rem] border border-border shadow-glow sm:grid-cols-2 lg:grid-cols-4">
          {clientTiles.map((t) => <ProductTile key={t.name} t={t} />)}
        </div>
        <p className="mt-4 text-center text-xs text-muted-foreground">Start free. Items marked planned are not yet available.</p>
      </div>
      <div>
        <StripHead eyebrow="Launchers" title="Play anywhere." link={<Link to="/download" className={more}>All downloads <ArrowRight className="h-4 w-4" /></Link>} />
        <div className="reveal grid overflow-hidden rounded-[2rem] border border-border shadow-glow md:grid-cols-3">
          {launcherTiles.map((t) => <ProductTile key={t.name} t={t} tall />)}
        </div>
      </div>
    </section>
  );
}

function Pillars() {
  const items = [
    { i: Zap, t: "Built for speed" }, { i: ShieldCheck, t: "Secure sign‑in" },
    { i: Globe, t: "One global identity" }, { i: Sparkles, t: "Endlessly customizable" },
  ];
  return (
    <section className="border-y border-border">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-px bg-border md:grid-cols-4">
        {items.map((x) => (
          <div key={x.t} className="flex items-center justify-center gap-2.5 bg-background px-3 py-6 text-center text-xs text-muted-foreground sm:gap-3 sm:px-6 sm:py-8 sm:text-sm">
            <x.i className="h-4 w-4 shrink-0 text-foreground" strokeWidth={1.75} /> {x.t}
          </div>
        ))}
      </div>
    </section>
  );
}

// Overview of the six products; each card jumps to the section that covers it, so nothing is shown twice.
const products = [
  { icon: Box, name: "Client", d: "Performance, HUD and gameplay tools.", span: "sm:col-span-2", href: "#client" },
  { icon: Rocket, name: "Launcher", d: "Versions, profiles, mods and modpacks.", href: "#launchers" },
  { icon: MessagesSquare, name: "Social", d: "Friends, messages, communities and voice.", href: "#social" },
  { icon: Globe2, name: "Servers", d: "Official multiplayer worlds and Global SMP.", href: "#servers" },
  { icon: Trophy, name: "Esports", d: "Tournaments, rankings and leaderboards.", href: "#esports" },
  { icon: ShoppingBag, name: "Store", d: "Memberships, cosmetics and badges.", span: "sm:col-span-2", href: "#client", id: "store" },
] as { icon: typeof Box; name: string; d: string; span?: string; href: string; id?: string }[];

function Ecosystem() {
  return (
    <section id="ecosystem" className="mx-auto max-w-7xl scroll-mt-16 px-6 py-24 md:py-32">
      <Head eyebrow="The ecosystem" title={<>Six products.<br /><span className="text-muted-foreground">One account.</span></>} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {products.map((p) => (
          <a key={p.name} id={p.id} href={p.href} className={`group reveal relative scroll-mt-32 overflow-hidden rounded-3xl border border-border bg-card-premium p-6 sm:p-8 lift ${p.span ?? ""}`}>
            <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-aurora opacity-0 blur-3xl transition-opacity duration-700 group-hover:opacity-60" />
            <div className="relative flex h-full flex-col">
              <span className="grid h-12 w-12 place-items-center rounded-[14px] icon-chip">
                <p.icon className="h-5 w-5" strokeWidth={1.6} />
              </span>
              <h3 className="mt-10 text-2xl font-semibold sm:mt-14"><span className="text-vlyo-flow">VYLO</span> {p.name}</h3>
              <p className="mt-2 text-muted-foreground">{p.d}</p>
              <span className="mt-auto inline-flex items-center gap-1 pt-6 text-sm opacity-60 transition group-hover:gap-2 group-hover:opacity-100">
                Learn more <ArrowRight className="h-4 w-4" />
              </span>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}

type Feature = { i: typeof Gauge; kicker: string; t: string; d: string; accent: string; visual: React.ReactNode };

const bars = [40, 65, 52, 80, 70, 95, 78, 88];
const features: Feature[] = [
  { i: Gauge, kicker: "Performance", t: "Performance first", d: "Optimized rendering for higher, steadier frame rates.", accent: "var(--brand)",
    visual: (
      <div className="flex flex-col items-center">
        <p className="text-5xl font-semibold leading-none tabular-nums">240<span className="ml-1 text-base text-muted-foreground">FPS</span></p>
        <div className="mt-4 flex h-10 items-end gap-1.5" aria-hidden>
          {bars.map((h, i) => <span key={i} className="animate-bar w-2 rounded-full bg-brand-gradient" style={{ height: `${h}%`, animationDelay: `${i * 0.15}s` }} />)}
        </div>
      </div>
    ) },
  { i: LayoutGrid, kicker: "Customize", t: "HUD editor", d: "Drag, resize and style every on‑screen element.", accent: "var(--brand-2)",
    visual: (
      <div className="relative h-24 w-44 rounded-xl border border-dashed border-border" aria-hidden>
        <span className="absolute left-2 top-2 rounded-md glass px-2 py-1 text-[10px]">FPS 240</span>
        <span className="absolute right-2 top-2 rounded-md glass px-2 py-1 text-[10px]">CPS 14</span>
        <span className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-md bg-brand-gradient px-2 py-1 text-[10px] text-primary-foreground transition-transform duration-500 group-hover:-translate-y-6">Armor HUD</span>
      </div>
    ) },
  { i: Crosshair, kicker: "Competitive", t: "Precision tools", d: "Crosshairs, keystrokes and CPS — tuned per profile.", accent: "var(--brand-3)",
    visual: (
      <div className="flex items-center gap-5" aria-hidden>
        <Crosshair className="animate-spin-slow h-12 w-12 text-foreground/80" strokeWidth={1.25} />
        <div className="grid grid-cols-3 gap-1">
          <span />{["W"].map((k) => <span key={k} className="grid h-8 w-8 place-items-center rounded-md bg-brand-gradient text-xs font-semibold text-primary-foreground">{k}</span>)}<span />
          {["A", "S", "D"].map((k) => <span key={k} className="grid h-8 w-8 place-items-center rounded-md glass text-xs font-semibold">{k}</span>)}
        </div>
      </div>
    ) },
  { i: Palette, kicker: "Style", t: "Themes", d: "Make the whole interface unmistakably yours.", accent: "var(--brand-4)",
    visual: (
      <div className="flex -space-x-3" aria-hidden>
        {["var(--brand)", "var(--brand-2)", "var(--brand-3)", "var(--brand-4)"].map((c, i) => (
          <span key={c} className="h-12 w-12 rounded-full border-2 border-background transition-transform duration-500 group-hover:-translate-y-1" style={{ background: c, transitionDelay: `${i * 60}ms` }} />
        ))}
      </div>
    ) },
  { i: Package, kicker: "Mods", t: "Mod manager", d: "Install and update in one click.", accent: "var(--brand-2)",
    visual: (
      <ul className="w-48 space-y-1.5 text-left text-xs" aria-hidden>
        {[["Sodium", true], ["Iris Shaders", true], ["Lithium", false]].map(([m, on]) => (
          <li key={m as string} className="flex items-center justify-between rounded-lg glass px-3 py-1.5">
            {m}
            <span className={`flex h-4 w-7 items-center rounded-full p-0.5 ${on ? "justify-end bg-brand-gradient" : "bg-muted"}`}><span className="h-3 w-3 rounded-full bg-foreground" /></span>
          </li>
        ))}
      </ul>
    ) },
  { i: Sparkles, kicker: "Identity", t: "Identity", d: "Cosmetics, emotes and badges that follow you.", accent: "var(--brand)",
    visual: (
      <div className="flex flex-wrap justify-center gap-2" aria-hidden>
        <span className="rounded-full bg-brand-gradient px-3 py-1 text-xs font-semibold text-primary-foreground">ELITE</span>
        <span className="rounded-full glass px-3 py-1 text-xs">Creator</span>
        <span className="rounded-full glass px-3 py-1 text-xs">Champion</span>
        <span className="rounded-full glass px-3 py-1 text-xs">Founder</span>
      </div>
    ) },
];

function FeatureTile({ f }: { f: Feature }) {
  return (
    <div className="group relative overflow-hidden bg-feature-tile px-6 py-12 sm:min-h-[26rem]" style={{ "--tile-accent": f.accent } as React.CSSProperties}>
      <div className="dots pointer-events-none absolute inset-0 opacity-40 mask-fade-b" />
      <div className="pointer-events-none absolute -bottom-24 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full bg-aurora opacity-0 blur-3xl transition-opacity duration-700 group-hover:opacity-60" />
      <div className="relative flex h-full flex-col items-center justify-between gap-8 text-center">
        <div className="flex flex-col items-center">
          <span className="grid h-12 w-12 place-items-center rounded-[14px] glass transition-transform duration-500 group-hover:-translate-y-1 group-hover:scale-110">
            <f.i className="h-5 w-5" strokeWidth={1.6} />
          </span>
          <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.22em] text-foreground/70">{f.kicker}</p>
          <h3 className="mt-2 text-3xl font-semibold leading-none md:text-4xl">{f.t}</h3>
          <p className="mt-3 max-w-[16rem] text-sm text-muted-foreground">{f.d}</p>
        </div>
        <div className="grid min-h-28 place-items-center transition-transform duration-700 group-hover:scale-105">{f.visual}</div>
      </div>
    </div>
  );
}

function Features() {
  return (
    <section id="features" className="relative scroll-mt-16 py-24 md:py-32">
      <div className="pointer-events-none absolute inset-x-0 top-1/3 h-[500px] bg-aurora opacity-15 blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-6">
        <Head center eyebrow="Features" title={<>Powerful by default.<br /><span className="text-muted-foreground">Personal by design.</span></>} />
        <div className="reveal grid gap-px overflow-hidden rounded-[2rem] border border-border bg-border shadow-glow sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => <FeatureTile key={f.t} f={f} />)}
        </div>
      </div>
    </section>
  );
}

function Platforms() {
  const rows = [
    { id: "esports", img: esportsImg, e: "Esports", t: "Built to compete.", d: "A dedicated competitive platform with tournaments, live rankings and fair‑play rules — open to every eligible player.", tags: ["BedWars", "SkyWars", "Sword PvP", "Crystal PvP", "UHC", "Practice"], cta: "See what's coming", href: "#roadmap" },
    { id: "servers", img: smpImg, e: "Global SMP", t: "A world worth sharing.", d: "The official VYLO survival server. Build, trade and explore with players everywhere.", tags: ["Java Edition", "Fair rules", "Community events", "Easy join"], cta: "Join Global SMP", href: "/download" },
    { id: "social", img: socialImg, e: "Social", t: "Your people, everywhere.", d: "Friends, presence, direct and group messages — with voice calls coming soon.", tags: ["Friends", "Messages", "Communities", "Voice · soon"], cta: "See what's coming", href: "#roadmap" },
  ];
  return (
    <section className="mx-auto max-w-7xl space-y-4 px-6 py-24 md:py-32">
      {rows.map((r, i) => (
        <div id={r.id} key={r.id} className="reveal relative scroll-mt-32 grid items-center gap-8 overflow-hidden rounded-3xl border border-border bg-card-premium p-6 sm:p-10 md:grid-cols-2 md:gap-10 lg:p-14">
          <div className={i % 2 ? "md:order-2" : ""}>
            <p className="inline-block text-sm font-semibold uppercase tracking-[0.18em] text-brand-gradient">{r.e}</p>
            <h3 className="mt-3 text-3xl font-semibold sm:text-4xl lg:text-5xl">{r.t}</h3>
            <p className="mt-5 max-w-md text-muted-foreground">{r.d}</p>
            {r.href === "/download"
              ? <Link to="/download" className={`mt-8 ${btnPrimary}`}>{r.cta} <ArrowRight className="h-4 w-4" /></Link>
              : <a href={r.href} className={`mt-8 ${btnPrimary}`}>{r.cta} <ArrowRight className="h-4 w-4" /></a>}
          </div>
          <div className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-border shadow-glow">
            <img src={r.img} alt={`${r.e} in VYLO`} width={1280} height={960} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-1000 group-hover:scale-105" />
            <div className="absolute inset-0 bg-tile-shade" />
            <div className="absolute inset-x-0 bottom-0 flex flex-wrap gap-1.5 p-3 sm:gap-2 sm:p-5">
              {r.tags.map((t) => <span key={t} className="rounded-full glass px-3 py-1 text-xs sm:px-4 sm:py-2 sm:text-sm">{t}</span>)}
            </div>
          </div>
        </div>
      ))}
    </section>
  );
}

const roadmapColumns: { status: string; s: string; c: string; fallback: string[] }[] = [
  { status: "available", s: "Available", c: "bg-chart-2", fallback: ["Client — Lite & Studio", "PC Launcher", "Global SMP"] },
  { status: "in_development", s: "In development", c: "bg-chart-3", fallback: ["VYLO Social", "Esports platform"] },
  { status: "planned", s: "Planned", c: "bg-brand-3", fallback: ["Server hosting", "Cloud sync"] },
  { status: "coming_soon", s: "Coming soon", c: "bg-brand-2", fallback: ["Android Launcher", "Voice calls"] },
];

function Roadmap() {
  const content = usePublicContent();
  // With a database connected the section shows exactly what staff published —
  // nothing is invented here. The built-in list is only the offline preview.
  if (supabaseConfigured && !content?.roadmap.length) return null;
  const items = content?.roadmap ?? [];
  const cols = roadmapColumns.map((col) => ({
    s: col.s,
    c: col.c,
    l: items.length
      ? items.filter((item) => item.status === col.status).map((item) => item.title)
      : col.fallback,
  }));
  if (!cols.some((col) => col.l.length)) return null;
  return (
    <section id="roadmap" className="mx-auto max-w-7xl px-6 py-24 md:py-32">
      <Head eyebrow="Roadmap" title="What's next." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cols.map((c) => (
          <div key={c.s} className="reveal rounded-3xl border border-border bg-card-premium p-7">
            <p className="flex items-center gap-2 text-sm"><span className={`h-2 w-2 rounded-full ${c.c}`} /> {c.s}</p>
            <ul className="mt-6 space-y-3">{c.l.map((x) => <li key={x} className="rounded-xl border border-border bg-surface-2/60 px-4 py-3 text-sm">{x}</li>)}</ul>
          </div>
        ))}
      </div>
    </section>
  );
}

const fallbackFaqs: [string, string][] = [
  ["What is VYLO?", "A connected ecosystem: client, launcher, social, servers, esports and store — all under one account."],
  ["Is VYLO free?", "Yes. Lite and Studio are free. Private and Private+ are optional memberships."],
  ["What's the difference between Lite and Studio?", "Studio adds the advanced HUD editor, themes, visual effects, presets and creator tools."],
  ["How do I download VYLO?", "Open Download, choose Client JAR, PC Launcher or Android Launcher, then pick your version."],
  ["Is Android supported?", "The Android Launcher is coming soon and will appear in Download when released."],
  ["How do I get support?", "Reach us through the official VYLO community channels. A dedicated Help Center is on the way."],
];

function Faq() {
  const content = usePublicContent();
  const faqs: [string, string][] = content?.faqs?.length
    ? content.faqs.map((f) => [f.question, f.answer] as [string, string])
    : supabaseConfigured
      ? []
      : fallbackFaqs;
  // No published answers yet: hide the block instead of showing sample questions.
  if (!faqs.length) return null;
  return (
    <section id="faq" className="mx-auto grid max-w-7xl gap-8 px-6 py-24 md:grid-cols-[1fr_1.4fr] md:gap-12 md:py-32">
      <Head eyebrow="FAQ" title="Questions, answered." />
      <Accordion type="single" collapsible className="reveal">
        {faqs.map(([q, a]) => (
          <AccordionItem key={q} value={q}>
            <AccordionTrigger className="py-5 text-left text-base font-medium hover:no-underline sm:py-6 sm:text-lg">{q}</AccordionTrigger>
            <AccordionContent className="text-base text-muted-foreground">{a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="px-4 pb-24 sm:px-6 md:pb-32">
      <div className="reveal relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] border border-border px-6 py-20 text-center sm:rounded-[2.5rem] md:py-28">
        <img src={beaconImg} alt="" width={1600} height={912} loading="lazy" className="animate-kenburns absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-tile-shade" />
        <div className="absolute inset-x-0 bottom-[-60%] h-[120%] bg-aurora blur-3xl opacity-50" />
        <div className="text-scene relative">
          <div className="mx-auto mb-10 w-fit">
            <BrandLogo size="lg" />
          </div>
          <h2 className="mx-auto max-w-3xl text-4xl font-semibold leading-[1.02] sm:text-5xl md:text-7xl">Your next experience starts here.</h2>
          <p className="mx-auto mt-6 max-w-md text-lg text-foreground/85">Built for players who want more.</p>
          <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/download" className={btnPrimary}>Download VYLO</Link>
            <a href="#social" className={btnGhost}>Join the community</a>
          </div>
        </div>
      </div>
    </section>
  );
}

function Index() {
  return (
    <main>
      <Hero />
      <SceneTiles />
      <Pillars />
      <Ecosystem />
      <Features />
      <Platforms />
      <Roadmap />
      <Faq />
      <FinalCta />
    </main>
  );
}
