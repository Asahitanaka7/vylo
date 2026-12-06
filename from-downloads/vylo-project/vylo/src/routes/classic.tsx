import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight, Check, Box, Rocket, MessagesSquare, Globe2, Trophy, ShoppingBag, Gauge, LayoutGrid,
  Crosshair, Palette, Package, Sparkles, ShieldCheck, Zap, Globe,
} from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { DownloadPicker } from "@/components/download-picker";
import { BrandIcon, type BrandName } from "@/components/brand-icons";
import { BrandLogo } from "@/components/logo";

export const Route = createFileRoute("/classic")({
  head: () => ({
    meta: [
      { title: "VYLO — Classic homepage" },
      { name: "robots", content: "noindex, nofollow" },
      { name: "description", content: "VYLO is one connected platform for play, creation, competition and community." },
      { property: "og:title", content: "VYLO — Classic homepage" },
      { property: "og:description", content: "One ecosystem. Endless possibilities." },
    ],
  }),
  component: ClassicHome,
});

const btnPrimary =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full btn-brand px-6 text-sm font-medium active:scale-[.98]";
const btnGhost =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full btn-soft px-6 text-sm font-medium";

function Head({ eyebrow, title, sub, center }: { eyebrow: string; title: React.ReactNode; sub?: string; center?: boolean }) {
  return (
    <div className={`reveal mb-14 max-w-2xl ${center ? "mx-auto text-center" : ""}`}>
      <p className="inline-block text-sm font-semibold uppercase tracking-[0.18em] text-brand-gradient">{eyebrow}</p>
      <h2 className="mt-3 text-4xl font-semibold leading-[1.05] md:text-6xl">{title}</h2>
      {sub && <p className="mt-5 text-lg text-muted-foreground">{sub}</p>}
    </div>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden pt-40 pb-24">
      <div className="pointer-events-none absolute inset-x-0 top-[38%] h-[700px] bg-aurora blur-3xl opacity-70 animate-blob" />
      <div className="pointer-events-none absolute inset-0 dots [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
      <div className="relative mx-auto max-w-5xl px-6 text-center">
        <div className="animate-rise relative mx-auto mb-10 w-fit">
          <div className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-aurora opacity-40 blur-3xl" />
          <div className="relative transition-transform duration-500 hover:scale-105">
            <BrandLogo size="xl" />
          </div>
        </div>
        <a href="#roadmap" className="animate-rise mx-auto inline-flex items-center gap-2 rounded-full glass px-1.5 py-1.5 pr-4 text-sm">
          <span className="rounded-full bg-brand-gradient px-2.5 py-0.5 text-xs font-medium text-primary-foreground">New</span>
          VYLO Launcher is now available <ArrowRight className="h-3.5 w-3.5" />
        </a>
        <h1 className="animate-rise mt-8 text-6xl font-semibold leading-[0.95] md:text-[7.5rem]" style={{ animationDelay: "100ms" }}>
          Beyond <span className="text-brand-gradient">the game.</span>
        </h1>
        <p className="animate-rise mx-auto mt-7 max-w-xl text-lg text-muted-foreground md:text-xl" style={{ animationDelay: "200ms" }}>
          One ecosystem for playing, creating, competing and connecting — tied together by a single identity.
        </p>
        <div className="animate-rise mt-10 flex flex-col justify-center gap-3 sm:flex-row" style={{ animationDelay: "300ms" }}>
          <Link to="/download" className={btnPrimary}>Download VYLO <ArrowRight className="h-4 w-4" /></Link>
          <a href="#ecosystem" className={btnGhost}>Explore the ecosystem</a>
        </div>
        <div className="animate-rise mt-10 flex items-center justify-center gap-5 text-muted-foreground" style={{ animationDelay: "380ms" }}>
          <span className="text-xs uppercase tracking-[0.18em]">Available on</span>
          {(["windows", "apple", "linux", "android"] as BrandName[]).map((b) => (
            <BrandIcon key={b} name={b} className="h-5 w-5 transition hover:text-foreground" />
          ))}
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
              <div className="absolute inset-0 bg-aurora opacity-50 blur-2xl" />
              <div className="relative">
                <p className="text-xs text-muted-foreground">Profile · Default</p>
                <p className="mt-2 text-3xl font-semibold">Ready to play</p>
                <button className="mt-6 rounded-full btn-brand px-6 py-2.5 text-sm font-medium">Launch</button>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-4">
              {[["Versions", "12"], ["Mods", "48"], ["Friends online", "—"]].map(([k, v]) => (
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

function Pillars() {
  const items = [
    { i: Zap, t: "Built for speed" }, { i: ShieldCheck, t: "Secure sign‑in" },
    { i: Globe, t: "One global identity" }, { i: Sparkles, t: "Endlessly customizable" },
  ];
  return (
    <section className="border-y border-border">
      <div className="mx-auto grid max-w-7xl grid-cols-2 md:grid-cols-4">
        {items.map((x) => (
          <div key={x.t} className="flex items-center justify-center gap-3 border-border px-6 py-8 text-sm text-muted-foreground [&:not(:last-child)]:md:border-r">
            <x.i className="h-4 w-4 text-foreground" strokeWidth={1.75} /> {x.t}
          </div>
        ))}
      </div>
    </section>
  );
}

const products = [
  { icon: Box, name: "Client", d: "Performance, HUD and gameplay tools.", span: "md:col-span-2" },
  { icon: Rocket, name: "Launcher", d: "Versions, profiles, mods and modpacks." },
  { icon: MessagesSquare, name: "Social", d: "Friends, messages, communities and voice." },
  { icon: Globe2, name: "Servers", d: "Official multiplayer worlds and Global SMP." },
  { icon: Trophy, name: "Esports", d: "Tournaments, rankings and leaderboards." },
  { icon: ShoppingBag, name: "Store", d: "Memberships, cosmetics and badges.", span: "md:col-span-2" },
];

function Ecosystem() {
  return (
    <section id="ecosystem" className="mx-auto max-w-7xl px-6 py-32">
      <Head eyebrow="The ecosystem" title={<>Six products.<br /><span className="text-muted-foreground">One account.</span></>} />
      <div className="grid gap-4 md:grid-cols-4">
        {products.map((p) => (
          <a key={p.name} href="#" className={`group reveal relative overflow-hidden rounded-3xl border border-border bg-card-premium p-8 lift ${p.span ?? ""}`}>
            <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-aurora opacity-0 blur-3xl transition-opacity duration-700 group-hover:opacity-60" />
            <div className="relative">
              <span className="grid h-12 w-12 place-items-center rounded-[14px] icon-chip">
                <p.icon className="h-5 w-5" strokeWidth={1.6} />
              </span>
              <h3 className="mt-14 text-2xl font-semibold">VYLO {p.name}</h3>
              <p className="mt-2 text-muted-foreground">{p.d}</p>
              <span className="mt-6 inline-flex items-center gap-1 text-sm opacity-60 transition group-hover:gap-2 group-hover:opacity-100">
                Learn more <ArrowRight className="h-4 w-4" />
              </span>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}

function DownloadSection() {
  return (
    <section id="download" className="relative mx-auto max-w-7xl px-6 py-32">
      <Head center eyebrow="Download" title="Choose your way in." sub="Pick a platform to see every available version." />
      <DownloadPicker />
    </section>
  );
}

const editions = [
  { n: "Lite", k: "For players", p: "Free", f: ["Launcher access", "Microsoft sign‑in", "Versions & profiles", "Mods & modpacks", "Basic HUD & overlays", "Global SMP access"] },
  { n: "Studio", k: "For creators", p: "Free", f: ["Everything in Lite", "Advanced HUD editor", "Custom themes", "Visual effects", "Presets & creator tools"] },
  { n: "Private", k: "For enthusiasts", p: "₹349", hot: true, f: ["Everything in Studio", "Private Edition for Windows", "Premium HUD & themes", "Android launcher (when released)", "Cloud sync (planned)", "2 GB hosting (planned)"] },
  { n: "Private+", k: "For the elite", p: "₹799", f: ["Everything in Private", "Animated ELITE identity", "Special name colours", "Exclusive badges & themes", "Priority support & early access", "8 GB hosting (planned)"] },
];

function Pricing() {
  return (
    <section id="client" className="mx-auto max-w-7xl px-6 py-32">
      <Head center eyebrow="Editions" title="Simple, transparent plans." sub="Start free. Upgrade when you want more." />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {editions.map((e) => (
          <div key={e.n} className={`reveal relative flex flex-col rounded-3xl p-8 lift ${e.hot ? "glass ring-brand shadow-glow" : "border border-border bg-card-premium"}`}>
            {e.hot && <div className="pointer-events-none absolute inset-0 -z-10 rounded-3xl bg-aurora opacity-30 blur-2xl" />}
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-semibold">{e.n}</h3>
              {e.hot && <span className="rounded-full bg-brand-gradient px-2.5 py-0.5 text-xs font-medium text-primary-foreground">Popular</span>}
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{e.k}</p>
            <p className="mt-8 text-5xl font-semibold">{e.p}<span className="text-base font-normal text-muted-foreground">{e.p !== "Free" && " /mo"}</span></p>
            <button className={`mt-8 w-full ${e.hot ? btnPrimary : btnGhost}`}>{e.p === "Free" ? "Get started" : "Upgrade"}</button>
            <ul className="mt-8 space-y-3 text-sm">
              {e.f.map((x) => (
                <li key={x} className={`flex gap-3 ${/planned|when/.test(x) ? "text-muted-foreground" : ""}`}>
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-foreground/80" strokeWidth={2} /> {x}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="mt-6 text-center text-xs text-muted-foreground">Items marked planned or "when released" are not yet available.</p>
    </section>
  );
}

const features = [
  { i: Gauge, t: "Performance first", d: "Optimized rendering for higher, steadier frame rates." },
  { i: LayoutGrid, t: "HUD editor", d: "Drag, resize and style every on‑screen element." },
  { i: Crosshair, t: "Precision tools", d: "Crosshairs, keystrokes and CPS — tuned per profile." },
  { i: Palette, t: "Themes", d: "Make the whole interface unmistakably yours." },
  { i: Package, t: "Mod manager", d: "Install and update in one click." },
  { i: Sparkles, t: "Identity", d: "Cosmetics, emotes and badges that follow you." },
];

function Features() {
  return (
    <section id="features" className="relative border-y border-border bg-surface py-32">
      <div className="mx-auto max-w-7xl px-6">
        <Head eyebrow="Features" title={<>Powerful by default.<br /><span className="text-muted-foreground">Personal by design.</span></>} />
        <div className="grid gap-px overflow-hidden rounded-3xl border border-border bg-border md:grid-cols-3">
          {features.map((f) => (
            <div key={f.t} className="group bg-surface p-10 transition-colors hover:bg-card">
              <span className="grid h-12 w-12 place-items-center rounded-[14px] icon-chip"><f.i className="h-5 w-5" strokeWidth={1.6} /></span>
              <h3 className="mt-10 text-xl font-semibold">{f.t}</h3>
              <p className="mt-2 text-muted-foreground">{f.d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Platforms() {
  const rows = [
    { id: "esports", e: "Esports", t: "Built to compete.", d: "A dedicated competitive platform with tournaments, live rankings and fair‑play rules — open to every eligible player.", tags: ["BedWars", "SkyWars", "Sword PvP", "Crystal PvP", "UHC", "Practice"], cta: "Enter Esports" },
    { id: "servers", e: "Global SMP", t: "A world worth sharing.", d: "The official VYLO survival server. Build, trade and explore with players everywhere.", tags: ["Java Edition", "Fair rules", "Community events", "Easy join"], cta: "Join Global SMP" },
    { id: "social", e: "Social", t: "Your people, everywhere.", d: "Friends, presence, direct and group messages — with voice calls coming soon.", tags: ["Friends", "Messages", "Communities", "Voice · soon"], cta: "Explore Social" },
  ];
  return (
    <section className="mx-auto max-w-7xl space-y-4 px-6 py-32">
      {rows.map((r, i) => (
        <div id={r.id} key={r.id} className="reveal relative grid items-center gap-10 overflow-hidden rounded-3xl border border-border bg-card-premium p-10 md:grid-cols-2 md:p-14">
          <div className={i % 2 ? "md:order-2" : ""}>
            <p className="inline-block text-sm font-semibold uppercase tracking-[0.18em] text-brand-gradient">{r.e}</p>
            <h3 className="mt-3 text-4xl font-semibold md:text-5xl">{r.t}</h3>
            <p className="mt-5 max-w-md text-muted-foreground">{r.d}</p>
            <button className={`mt-8 ${btnPrimary}`}>{r.cta} <ArrowRight className="h-4 w-4" /></button>
          </div>
          <div className="relative grid aspect-[4/3] place-items-center overflow-hidden rounded-2xl border border-border dots">
            <div className="absolute inset-0 bg-aurora opacity-40 blur-3xl" style={{ transform: `rotate(${i * 120}deg)` }} />
            <div className="relative flex max-w-xs flex-wrap justify-center gap-2">
              {r.tags.map((t) => <span key={t} className="rounded-full glass px-4 py-2 text-sm">{t}</span>)}
            </div>
          </div>
        </div>
      ))}
    </section>
  );
}

function Roadmap() {
  const cols = [
    { s: "Available", c: "bg-chart-2", l: ["Client — Lite & Studio", "PC Launcher", "Global SMP"] },
    { s: "In development", c: "bg-chart-3", l: ["VYLO Social", "Esports platform"] },
    { s: "Planned", c: "bg-brand-3", l: ["Server hosting", "Cloud sync"] },
    { s: "Coming soon", c: "bg-brand-2", l: ["Android Launcher", "Voice calls"] },
  ];
  return (
    <section id="roadmap" className="mx-auto max-w-7xl px-6 py-32">
      <Head eyebrow="Roadmap" title="What's next." />
      <div className="grid gap-4 md:grid-cols-4">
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

const faqs: [string, string][] = [
  ["What is VYLO?", "A connected ecosystem: client, launcher, social, servers, esports and store — all under one account."],
  ["Is VYLO free?", "Yes. Lite and Studio are free. Private and Private+ are optional memberships."],
  ["What's the difference between Lite and Studio?", "Studio adds the advanced HUD editor, themes, visual effects, presets and creator tools."],
  ["How do I download VYLO?", "Open Download, choose Client JAR, PC Launcher or Android Launcher, then pick your version."],
  ["Is Android supported?", "The Android Launcher is coming soon and will appear in Download when released."],
  ["How do I get support?", "Visit the Help Center or reach us through the official community channels."],
];

function Faq() {
  return (
    <section id="faq" className="mx-auto grid max-w-7xl gap-12 px-6 py-32 md:grid-cols-[1fr_1.4fr]">
      <Head eyebrow="FAQ" title="Questions, answered." />
      <Accordion type="single" collapsible className="reveal">
        {faqs.map(([q, a]) => (
          <AccordionItem key={q} value={q}>
            <AccordionTrigger className="py-6 text-left text-lg font-medium hover:no-underline">{q}</AccordionTrigger>
            <AccordionContent className="text-base text-muted-foreground">{a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="px-6 pb-32">
      <div className="reveal relative mx-auto max-w-7xl overflow-hidden rounded-[2.5rem] border border-border px-6 py-28 text-center">
        <div className="absolute inset-x-0 bottom-[-40%] h-[120%] bg-aurora blur-3xl opacity-80" />
        <div className="relative">
          <div className="mx-auto mb-10 w-fit">
            <BrandLogo size="lg" />
          </div>
          <h2 className="mx-auto max-w-3xl text-5xl font-semibold leading-[1.02] md:text-7xl">Your next experience starts here.</h2>
          <p className="mx-auto mt-6 max-w-md text-lg text-muted-foreground">Built for players who want more.</p>
          <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/download" className={btnPrimary}>Download VYLO</Link>
            <a href="#" className={btnGhost}>Join the community</a>
          </div>
        </div>
      </div>
    </section>
  );
}

function ClassicHome() {
  return (
    <main>
      <Hero />
      <Pillars />
      <Ecosystem />
      <DownloadSection />
      <Features />
      <Pricing />
      <Platforms />
      <Roadmap />
      <Faq />
      <FinalCta />
    </main>
  );
}
