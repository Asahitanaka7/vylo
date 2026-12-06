import { useRef, useState } from "react";
import { Box, Monitor, Smartphone, Download, ChevronRight, ArrowLeft } from "lucide-react";
import { BrandIcon, type BrandName } from "@/components/brand-icons";

type Variant = { name: string; detail: string; file: string; size: string; tag?: string; brand?: BrandName };
type Category = {
  id: string;
  title: string;
  kicker: string;
  desc: string;
  icon: typeof Box;
  soon?: boolean;
  platforms: BrandName[];
  variants: Variant[];
};

export const categories: Category[] = [
  {
    id: "client",
    title: "Client JAR",
    kicker: "01 — For modded setups",
    desc: "The standalone VLYO Client file. Drop it into your own launcher or mod folder.",
    icon: Box,
    platforms: ["modrinth", "curseforge"],
    variants: [
      { name: "Fabric 1.21.x", detail: "Latest release · Fabric Loader 0.16+", file: "vlyo-client-fabric-1.21.jar", size: "18 MB", tag: "Recommended" },
      { name: "Forge 1.20.1", detail: "Forge 47.x · long-term support", file: "vlyo-client-forge-1.20.1.jar", size: "21 MB" },
      { name: "NeoForge 1.21.x", detail: "NeoForge 21.x", file: "vlyo-client-neoforge-1.21.jar", size: "19 MB" },
      { name: "Legacy 1.8.9", detail: "Classic PvP · Forge 1.8.9", file: "vlyo-client-1.8.9.jar", size: "12 MB" },
    ],
  },
  {
    id: "pc",
    title: "PC Launcher",
    kicker: "02 — Full experience",
    desc: "The complete VLYO Launcher with Microsoft login, profiles, versions, mods and modpacks.",
    icon: Monitor,
    platforms: ["windows", "apple", "linux"],
    variants: [
      { name: "Windows", brand: "windows", detail: "Windows 10 / 11 · 64-bit installer (.exe)", file: "VLYO-Setup-x64.exe", size: "92 MB", tag: "Most popular" },
      { name: "macOS", brand: "apple", detail: "macOS 12+ · Apple Silicon & Intel (.dmg)", file: "VLYO-universal.dmg", size: "104 MB" },
      { name: "Linux", brand: "linux", detail: "AppImage · .deb · .rpm", file: "VLYO-x86_64.AppImage", size: "98 MB" },
    ],
  },
  {
    id: "android",
    title: "Android Launcher",
    kicker: "03 — Play on the go",
    desc: "The VLYO Launcher for Android devices. Run Minecraft Java Edition with VLYO on mobile.",
    icon: Smartphone,
    soon: true,
    platforms: ["android"],
    variants: [
      { name: "ARM64 (arm64-v8a)", brand: "android", detail: "Most modern phones · Android 9+", file: "vlyo-android-arm64.apk", size: "64 MB", tag: "Recommended" },
      { name: "ARMv7 (armeabi-v7a)", brand: "android", detail: "Older 32-bit devices", file: "vlyo-android-armv7.apk", size: "61 MB" },
      { name: "x86_64", brand: "android", detail: "Emulators & Chromebooks", file: "vlyo-android-x86_64.apk", size: "66 MB" },
    ],
  },
];

export function DownloadPicker() {
  const [active, setActive] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const top = useRef<HTMLDivElement>(null);
  // Switching views keeps the picker's top in sight (on phones the list is long).
  const go = (id: string | null) => {
    setActive(id);
    setPicked(null);
    const el = top.current;
    if (el && el.getBoundingClientRect().top < 0) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 120, behavior: "smooth" });
  };
  const cat = categories.find((c) => c.id === active);

  if (cat) {
    const Icon = cat.icon;
    return (
      <div key={cat.id} ref={top} className="animate-rise scroll-mt-32">
        <button
          onClick={() => go(null)}
          className="mb-8 inline-flex items-center gap-2 font-display text-xs tracking-wide text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> All downloads
        </button>
        <div className="mb-10 flex items-center gap-4 sm:gap-5">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-[14px] icon-chip">
            <Icon className="h-6 w-6" strokeWidth={1.6} />
          </span>
          <div className="min-w-0">
            <p className="eyebrow">{cat.kicker}</p>
            <h2 className="text-3xl font-semibold md:text-4xl">{cat.title}</h2>
            {cat.soon && <p className="mt-1 text-sm text-muted-foreground">Coming soon — these builds will appear here at release.</p>}
          </div>
        </div>
        <div className={`grid gap-4 ${cat.variants.length === 4 ? "md:grid-cols-2" : "md:grid-cols-3"}`}>
          {cat.variants.map((v) => (
            <div
              key={v.name}
              className="group relative flex flex-col rounded-2xl border border-border bg-card-premium lift p-7 transition hover:border-primary/60"
            >
              {v.tag && (
                <span className="absolute right-5 top-5 rounded-full bg-primary/15 px-3 py-1 font-display text-[10px] tracking-wide text-primary">
                  {v.tag}
                </span>
              )}
              {v.brand && (
                <span className="mb-6 grid h-12 w-12 place-items-center rounded-[14px] icon-chip">
                  <BrandIcon name={v.brand} className="h-5 w-5" />
                </span>
              )}
              <h3 className="pr-24 text-2xl font-semibold">{v.name}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{v.detail}</p>
              <p className="mt-6 break-all font-mono text-xs text-muted-foreground">{v.file} · {v.size}</p>
              {cat.soon ? (
                <span className="inline-flex h-12 items-center justify-center rounded-full mt-6 btn-soft font-display text-sm font-semibold tracking-wide text-muted-foreground">Coming soon</span>
              ) : (
                <button
                  onClick={() => setPicked(v.file)}
                  className="mt-6 inline-flex h-12 items-center justify-center gap-2 rounded-full btn-brand font-display text-sm font-semibold tracking-wide"
                >
                  <Download className="h-4 w-4" /> {picked === v.file ? "Release build not published yet" : "Download"}
                </button>
              )}
              {picked === v.file && (
                <p role="status" className="mt-3 text-center text-xs text-muted-foreground">
                  Your download will start here once the first release is live.
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div ref={top} className="grid gap-4 md:grid-cols-3">
      {categories.map((c, i) => {
        const Icon = c.icon;
        return (
          <button
            key={c.id}
            onClick={() => go(c.id)}
            style={{ animationDelay: `${i * 100}ms` }}
            className="animate-rise group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card-premium lift p-8 text-left transition hover:border-primary/60"
          >
            <span className="absolute inset-x-0 top-0 h-px origin-left scale-x-0 bg-brand-gradient transition-transform duration-500 group-hover:scale-x-100" />
            <div className="flex items-start justify-between">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-[14px] icon-chip">
                <Icon className="h-6 w-6" strokeWidth={1.6} />
              </span>
              <div className="flex gap-1.5">
                {c.platforms.map((p) => (
                  <span key={p} className="grid h-8 w-8 place-items-center rounded-full btn-soft text-muted-foreground">
                    <BrandIcon name={p} className="h-3.5 w-3.5" />
                  </span>
                ))}
              </div>
            </div>
            <p className="eyebrow mt-8">{c.kicker}</p>
            <h3 className="mt-2 text-3xl font-semibold">{c.title}</h3>
            <p className="mt-3 flex-1 text-sm leading-relaxed text-muted-foreground">{c.desc}</p>
            <div className="mt-8 flex items-center justify-between border-t border-border pt-5">
              <span className="text-xs text-muted-foreground">{c.soon ? "Coming soon" : `${c.variants.length} variants`}</span>
              <span className="inline-flex items-center gap-1 font-display text-xs font-semibold tracking-wide text-primary">
                {c.soon ? "Preview" : "Choose"} <ChevronRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
