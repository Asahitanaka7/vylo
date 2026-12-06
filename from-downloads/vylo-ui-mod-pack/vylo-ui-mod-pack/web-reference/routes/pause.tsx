import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  Award,
  BarChart3,
  Boxes,
  Clock,
  Compass,
  Gauge,
  LogOut,
  MapPin,
  MessageSquare,
  Music,
  Pause,
  Play,
  Settings2,
  Share2,
  SkipForward,
  User,
  Users,
  Wifi,
} from "lucide-react";
import { Backdrop } from "@/components/vylo/Backdrop";
import { VyloLogo } from "@/components/vylo/Logo";
import { VyloButton, vyloButton } from "@/components/vylo/VyloButton";
import { Toggle } from "@/components/vylo/controls";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/pause")({
  head: () => ({
    meta: [
      { title: "VYLO Client — Pause Menu Redesign" },
      {
        name: "description",
        content: "Redesigned in-game pause menu for VYLO Client with session info, quick toggles and music.",
      },
      { property: "og:title", content: "VYLO Client — Pause Menu Redesign" },
      {
        property: "og:description",
        content: "Redesigned in-game pause menu for VYLO Client with session info, quick toggles and music.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PauseScreen,
});

const gridButtons = [
  { icon: Award, label: "Advancements" },
  { icon: BarChart3, label: "Statistics" },
  { icon: Settings2, label: "Options" },
  { icon: Boxes, label: "Mods", to: "/mods" as const },
  { icon: Share2, label: "Open to LAN" },
  { icon: MessageSquare, label: "Feedback" },
];

function PauseScreen() {
  const [quick, setQuick] = useState({ Keystrokes: true, Zoom: true, "Music HUD": true, Watermark: false });
  const [playing, setPlaying] = useState(true);

  return (
    <main className="relative h-full w-full overflow-hidden text-foreground">
      <Backdrop dim />

      <header className="relative z-10 flex items-center justify-between px-10 pt-7">
        <VyloLogo version="v4.0.1" />
        <div className="glass flex items-center gap-2 rounded-full px-4 py-2 text-sm">
          <Pause className="h-4 w-4 text-brand-2" />
          <span className="font-semibold">Game paused</span>
          <span className="text-muted-foreground">· Esc to resume</span>
        </div>
        <div className="w-[180px]" />
      </header>

      <section className="relative z-10 grid h-[calc(100%-110px)] grid-cols-[1fr_520px_1fr] items-center gap-10 px-16">
        {/* Left: player */}
        <div className="flex flex-col gap-4 justify-self-end w-[340px]">
          <div className="glass rounded-2xl p-5 animate-fade-up">
            <div className="flex items-center gap-3">
              <div className="grid h-12 w-12 place-items-center rounded-xl bg-gradient-brand">
                <User className="h-6 w-6 text-primary-foreground" />
              </div>
              <div>
                <div className="font-semibold">Asahitanaka</div>
                <div className="text-xs text-muted-foreground">Survival · Overworld</div>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-3 gap-2 font-mono text-xs">
              {[
                ["X", "-214"],
                ["Y", "72"],
                ["Z", "1 038"],
              ].map(([k, v]) => (
                <div key={k} className="rounded-lg bg-muted/70 px-2.5 py-2">
                  <div className="text-muted-foreground">{k}</div>
                  <div className="mt-0.5 text-foreground">{v}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-col gap-2.5 text-sm">
              <Info icon={MapPin} label="Biome" value="Cherry Grove" />
              <Info icon={Compass} label="Facing" value="North-East" />
              <Info icon={Gauge} label="FPS" value="412" accent />
            </div>
          </div>
        </div>

        {/* Center: menu */}
        <div className="glass-strong rounded-3xl p-8 animate-fade-up" style={{ animationDelay: "60ms" }}>
          <p className="eyebrow text-gradient-brand">Paused · play.vylo.gg</p>
          <h1 className="mt-2 text-5xl font-bold tracking-tight">Game paused</h1>

          <VyloButton variant="cta" size="xl" className="mt-7 w-full justify-center">
            <Play className="h-5 w-5" /> Back to game
          </VyloButton>

          <div className="mt-3 grid grid-cols-2 gap-3">
            {gridButtons.map((b) => {
              const Icon = b.icon;
              return b.to ? (
                <Link key={b.label} to={b.to} className={vyloButton({ variant: "glass", size: "lg" })}>
                  <Icon className="h-[18px] w-[18px] text-brand-2" /> {b.label}
                </Link>
              ) : (
                <VyloButton key={b.label} variant="glass" size="lg">
                  <Icon className="h-[18px] w-[18px] text-muted-foreground" /> {b.label}
                </VyloButton>
              );
            })}
          </div>

          <div className="my-6 h-px bg-border" />

          <Link
            to="/"
            className={cn(
              vyloButton({ variant: "glass", size: "lg" }),
              "w-full justify-center text-destructive hover:border-destructive/40",
            )}
          >
            <LogOut className="h-[18px] w-[18px]" /> Disconnect
          </Link>
        </div>

        {/* Right: session, toggles, music */}
        <div className="flex w-[360px] flex-col gap-4">
          <div className="glass rounded-2xl p-5 animate-fade-up" style={{ animationDelay: "120ms" }}>
            <p className="eyebrow text-[10px] text-muted-foreground">Session</p>
            <div className="mt-3 flex flex-col gap-2.5 text-sm">
              <Info icon={Wifi} label="Ping" value="24 ms" accent />
              <Info icon={Users} label="Players" value="128 / 500" />
              <Info icon={Clock} label="Played" value="1h 24m" />
            </div>
          </div>

          <div className="glass rounded-2xl p-5 animate-fade-up" style={{ animationDelay: "160ms" }}>
            <div className="flex items-center justify-between">
              <p className="eyebrow text-[10px] text-muted-foreground">Quick toggles</p>
              <Link to="/mods" className="text-xs font-semibold text-brand-2">
                All mods
              </Link>
            </div>
            <div className="mt-3 flex flex-col gap-3">
              {Object.entries(quick).map(([name, on]) => (
                <div key={name} className="flex items-center justify-between text-sm">
                  <span className={on ? "text-foreground" : "text-muted-foreground"}>{name}</span>
                  <Toggle checked={on} onChange={(v) => setQuick((q) => ({ ...q, [name]: v }))} label={name} />
                </div>
              ))}
            </div>
          </div>

          <div className="glass flex items-center gap-4 rounded-2xl p-4 animate-fade-up" style={{ animationDelay: "200ms" }}>
            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-gradient-brand">
              <Music className="h-6 w-6 text-primary-foreground" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold">Sweden</div>
              <div className="truncate text-xs text-muted-foreground">C418 · Volume Alpha</div>
              <div className="mt-2 h-1 rounded-full bg-muted">
                <div className="h-full w-2/5 rounded-full bg-gradient-cta" />
              </div>
            </div>
            <div className="flex gap-1">
              <VyloButton variant="ghost" size="sm" aria-label={playing ? "Pause music" : "Play music"} onClick={() => setPlaying((p) => !p)} className="px-2">
                {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </VyloButton>
              <VyloButton variant="ghost" size="sm" aria-label="Next song" className="px-2">
                <SkipForward className="h-4 w-4" />
              </VyloButton>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

function Info({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: typeof Wifi;
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <Icon className="h-4 w-4 text-muted-foreground" />
      <span className="text-muted-foreground">{label}</span>
      <span className={cn("ml-auto font-mono text-xs", accent ? "text-success" : "text-foreground")}>{value}</span>
    </div>
  );
}
