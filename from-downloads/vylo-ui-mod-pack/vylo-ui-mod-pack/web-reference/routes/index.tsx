import { createFileRoute } from "@tanstack/react-router";
import { Home, List, Settings2, Shirt, Sparkles, User, Volume2 } from "lucide-react";
import { Backdrop } from "@/components/vylo/Backdrop";
import { MenuButtons, NewsCard, QuickJoin, StatusBar, TopBar, news } from "@/components/vylo/HomeChrome";
import { VyloMark } from "@/components/vylo/Logo";
import { usePrefs } from "@/components/vylo/prefs";
import { TilesLayout } from "@/components/vylo/TilesLayout";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "VYLO Client — Title Screen Redesign" },
      {
        name: "description",
        content: "Redesigned Minecraft title screen for VYLO Client 4.0.1 in three layouts and two themes.",
      },
      { property: "og:title", content: "VYLO Client — Title Screen Redesign" },
      {
        property: "og:description",
        content: "Redesigned Minecraft title screen for VYLO Client 4.0.1 in three layouts and two themes.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TitleScreen,
});

function TitleScreen() {
  const { layout } = usePrefs();
  return (
    <main className="relative h-full w-full overflow-hidden text-foreground">
      <Backdrop />
      <TopBar />
      {layout === "split" ? <SplitLayout /> : layout === "centered" ? <CenteredLayout /> : <TilesLayout />}
      <StatusBar showPill={layout === "split"} />
    </main>
  );
}

/** Layout A — content on the left, news on the right. */
function SplitLayout() {
  return (
    <section className="relative z-10 grid h-[calc(100%-150px)] grid-cols-12 items-center gap-10 px-16">
      <div className="col-span-7 max-w-xl">
        <p className="eyebrow text-gradient-brand animate-fade-up">Minecraft 1.21.11 · Fabric</p>
        <h1
          className="mt-4 text-[88px] font-bold leading-[0.95] tracking-tight animate-fade-up"
          style={{ animationDelay: "60ms" }}
        >
          Play <span className="text-gradient-brand">VYLO</span>
        </h1>
        <p className="mt-4 max-w-lg text-lg text-muted-foreground animate-fade-up" style={{ animationDelay: "120ms" }}>
          Smooth frames, clean HUDs and your mods in one place.
        </p>
        <MenuButtons className="mt-9 max-w-md animate-fade-up" />
        <QuickJoin className="mt-6 max-w-md animate-fade-up" style={{ animationDelay: "240ms" }} />
      </div>

      <aside className="col-span-5 flex flex-col items-end gap-4">
        <div className="flex w-full max-w-sm items-center justify-between">
          <span className="eyebrow text-muted-foreground">What's new</span>
          <Sparkles className="h-4 w-4 text-brand-2" />
        </div>
        {news.map((n, i) => (
          <NewsCard
            key={n.title}
            item={n}
            highlight={i === 0}
            className="max-w-sm animate-fade-up"
            style={{ animationDelay: `${200 + i * 80}ms` }}
          />
        ))}
      </aside>
    </section>
  );
}

const dockLeft = [
  { icon: Home, label: "Home", active: true },
  { icon: Shirt, label: "Wardrobe" },
  { icon: User, label: "Profile" },
];
const dockRight = [
  { icon: Settings2, label: "Options" },
  { icon: Volume2, label: "Sound" },
  { icon: List, label: "More" },
];

/** Layout B — logo and buttons in the center, dock at the bottom. */
function CenteredLayout() {
  return (
    <>
      <section className="relative z-10 flex h-[calc(100%-260px)] flex-col items-center justify-center text-center">
        <div className="relative animate-fade-up">
          <div className="absolute inset-0 -z-10 scale-150 rounded-full bg-brand-2/35 blur-3xl" />
          <VyloMark className="h-28 w-28 animate-float" />
        </div>
        <p className="eyebrow mt-6 text-muted-foreground animate-fade-up" style={{ animationDelay: "60ms" }}>
          Minecraft 1.21.11 · Fabric
        </p>
        <h1
          className="mt-2 pl-[0.3em] text-[96px] font-light leading-none tracking-[0.3em] text-gradient-brand animate-fade-up"
          style={{ animationDelay: "100ms" }}
        >
          VYLO
        </h1>
        <MenuButtons className="mt-10 w-[460px] text-left animate-fade-up" />
      </section>

      {/* Bottom row: quick join · dock · news */}
      <div className="absolute inset-x-10 bottom-20 z-10 flex items-end justify-between">
        <QuickJoin className="w-[380px] animate-fade-up" style={{ animationDelay: "240ms" }} />

        <nav className="glass relative flex items-center gap-2 rounded-full px-3 py-2.5 animate-fade-up" style={{ animationDelay: "200ms" }}>
          {dockLeft.map((d) => (
            <DockButton key={d.label} {...d} />
          ))}
          <div className="mx-3 -my-8">
            <button
              aria-label="VYLO menu"
              className="glass-strong ring-gradient grid h-[76px] w-[76px] place-items-center rounded-full transition-transform duration-300 hover:scale-105"
            >
              <VyloMark className="h-10 w-10" />
            </button>
          </div>
          {dockRight.map((d) => (
            <DockButton key={d.label} {...d} />
          ))}
        </nav>

        <NewsCard item={news[0]!} highlight className="w-[380px] animate-fade-up" style={{ animationDelay: "280ms" }} />
      </div>
    </>
  );
}

function DockButton({ icon: Icon, label, active }: { icon: typeof Home; label: string; active?: boolean }) {
  return (
    <button
      aria-label={label}
      className={cn(
        "grid h-12 w-12 place-items-center rounded-2xl transition-all duration-200",
        active ? "bg-gradient-cta text-primary-foreground shadow-glow" : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
      )}
    >
      <Icon className="h-5 w-5" />
    </button>
  );
}
