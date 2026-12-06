import { createFileRoute } from "@tanstack/react-router";
import { DownloadPicker } from "@/components/download-picker";

export const Route = createFileRoute("/download")({
  head: () => ({
    meta: [
      { title: "Download VYLO — Client, PC Launcher & Android" },
      { name: "description", content: "Download the VYLO Client JAR, the PC Launcher for Windows, macOS and Linux, or the Android Launcher." },
      { property: "og:title", content: "Download VYLO" },
      { property: "og:description", content: "Client JAR, PC Launcher and Android Launcher downloads." },
    ],
  }),
  component: DownloadPage,
});

function DownloadPage() {
  return (
    <main className="relative min-h-screen overflow-hidden pb-24 pt-32 md:pb-32 md:pt-40">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[500px] bg-aurora opacity-40 blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="animate-rise inline-block text-sm font-semibold uppercase tracking-[0.18em] text-brand-gradient">Download</p>
          <h1 className="animate-rise mt-3 text-[3.25rem] font-semibold sm:text-6xl md:text-8xl">Get <span className="text-vlyo-flow">VYLO</span></h1>
          <p className="animate-rise mt-5 text-lg text-muted-foreground">Choose a platform to see every available version.</p>
        </div>
        <div className="mt-12 md:mt-16"><DownloadPicker /></div>
        <p className="mt-10 text-center text-xs text-muted-foreground">Download links are placeholders until release builds are published.</p>
      </div>
    </main>
  );
}
