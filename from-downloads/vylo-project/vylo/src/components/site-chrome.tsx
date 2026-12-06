import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Menu, ShoppingCart, User, X, Download, ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/logo";
import { ExternalLink } from "lucide-react";
import { BrandIcon, type BrandName } from "@/components/brand-icons";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const discord = "https://discord.gg/uFBKuFJgMg";

const nav = [
  { label: "Home", hash: "" },
  { label: "Client", hash: "client" },
  { label: "Features", hash: "features" },
  { label: "Servers", hash: "servers" },
  { label: "Esports", hash: "esports" },
  { label: "Social", hash: "social" },
  { label: "Store", hash: "store" },
  { label: "FAQ", hash: "faq" },
];

/** On the homepage, "Home" scrolls back to the top instead of doing nothing. */
function useScrollTopOnHome() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (hash: string) => {
    if (!hash && path === "/") window.scrollTo({ top: 0, behavior: "smooth" });
  };
}

export function Logo({ onClick }: { onClick?: () => void }) {
  return (
    <Link to="/" aria-label="VYLO home" onClick={onClick} className="group flex shrink-0 items-center gap-2.5">
      <span className="transition-transform duration-300 group-hover:scale-105">
        <BrandLogo />
      </span>
      <span className="font-display text-xl font-semibold tracking-[0.06em]">VYLO</span>
    </Link>
  );
}

const iconBtn =
  "grid h-10 w-10 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function SiteHeader() {
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const toTop = useScrollTopOnHome();

  useEffect(() => {
    const on = () => setSolid(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  // Lock page scroll and allow Escape while the phone menu is open.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [open]);

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 pt-[env(safe-area-inset-top)] transition-[background-color,box-shadow,border-color] duration-500 ${
          solid ? "glass rounded-none border-x-0! border-t-0!" : "border-b border-transparent bg-transparent"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <Logo onClick={() => toTop("")} />
          <div className="flex items-center gap-1 sm:gap-2">
            <Link to="/" hash="store" aria-label="Store" className={`hidden sm:grid ${iconBtn}`}>
              <ShoppingCart className="h-5 w-5" />
            </Link>
            <Popover>
              <PopoverTrigger aria-label="Account" className={`hidden sm:grid ${iconBtn}`}>
                <User className="h-5 w-5" />
              </PopoverTrigger>
              <PopoverContent align="end" className="w-72 rounded-2xl glass p-5">
                <p className="text-sm font-semibold">VYLO accounts are coming soon</p>
                <p className="mt-1.5 text-sm text-muted-foreground">One account will sign you in to the client, launcher, social and store.</p>
                <Link to="/download" className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-full btn-brand px-4 text-xs font-semibold">
                  Get VYLO now <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </PopoverContent>
            </Popover>
            <Link
              to="/download"
              className="inline-flex h-10 items-center gap-2 rounded-full btn-brand px-4 font-display text-sm font-semibold tracking-wide sm:px-5"
            >
              <Download className="h-4 w-4" /> Download
            </Link>
            <button aria-label="Menu" aria-expanded={open} onClick={() => setOpen(true)} className={`lg:hidden ${iconBtn} text-foreground`}>
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
        <nav aria-label="Main" className="hidden border-t border-border/60 lg:block">
          <ul className="mx-auto flex h-11 max-w-7xl items-center justify-center gap-1 px-6">
            {nav.map((n) => (
              <li key={n.label}>
                <Link
                  to="/"
                  {...(n.hash ? { hash: n.hash } : {})}
                  onClick={() => toTop(n.hash)}
                  className="rounded-full px-3.5 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground"
                >
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      {/* Rendered outside the header: the header's blur would otherwise trap this fixed overlay inside its 64px bar. */}
      {open && (
        <div role="dialog" aria-modal="true" aria-label="Menu" className="fixed inset-0 z-[60] flex flex-col overflow-y-auto bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur-xl animate-rise lg:hidden" style={{ animationDuration: "0.35s" }}>
          <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-aurora opacity-20 blur-3xl" />
          <div className="relative flex h-16 shrink-0 items-center justify-between px-4 sm:px-6">
            <Logo onClick={() => { setOpen(false); toTop(""); }} />
            <button aria-label="Close menu" onClick={() => setOpen(false)} className={`${iconBtn} text-foreground`}><X className="h-6 w-6" /></button>
          </div>
          <ul className="relative px-4 pt-4 sm:px-6">
            {nav.map((n) => (
              <li key={n.label}>
                <Link
                  to="/"
                  {...(n.hash ? { hash: n.hash } : {})}
                  onClick={() => { setOpen(false); toTop(n.hash); }}
                  className="flex items-center justify-between border-b border-border py-4 font-display text-lg tracking-wide"
                >
                  {n.label} <ArrowRight className="h-4 w-4 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
          <div className="relative mt-auto px-4 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-8 sm:px-6">
            <Link to="/download" onClick={() => setOpen(false)} className="flex h-12 w-full items-center justify-center gap-2 rounded-full btn-brand font-display text-sm font-semibold tracking-wide">
              <Download className="h-4 w-4" /> Download VYLO
            </Link>
          </div>
        </div>
      )}
    </>
  );
}

const socials: BrandName[] = ["discord", "youtube", "x", "instagram", "tiktok", "github"];
const socialLabel: Record<string, string> = { discord: "Discord", youtube: "YouTube", x: "X", instagram: "Instagram", tiktok: "TikTok", github: "GitHub" };

type FooterLink = { l: string; hash?: string; to?: "/download" };
const cols: { t: string; l: FooterLink[] }[] = [
  { t: "Products", l: [{ l: "VYLO Client", hash: "client" }, { l: "VYLO Launcher", hash: "launchers" }, { l: "VYLO Social", hash: "social" }, { l: "VYLO Servers", hash: "servers" }] },
  { t: "Platform", l: [{ l: "Esports", hash: "esports" }, { l: "Store", hash: "store" }, { l: "Download", to: "/download" }, { l: "Roadmap", hash: "roadmap" }] },
  { t: "Support", l: [{ l: "FAQ", hash: "faq" }, { l: "Help Center" }, { l: "Contact" }, { l: "Status" }] },
  { t: "Legal", l: [{ l: "Terms" }, { l: "Privacy" }, { l: "Refunds" }, { l: "Brand" }] },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-surface pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-12 px-6 py-16 md:grid-cols-4 lg:grid-cols-6">
        <div className="col-span-2 space-y-4 md:col-span-4 lg:col-span-2">
          <Logo />
          <p className="max-w-xs text-sm text-muted-foreground">Beyond the game. One ecosystem for players who want more from Minecraft.</p>
          <ul className="flex flex-wrap gap-2 pt-2" aria-label="Community channels">
            {socials.map((s) => {
              if (s === "discord") {
                return (
                  <li key={s}>
                    <a href={discord} target="_blank" rel="noopener noreferrer" className="grid h-10 w-10 place-items-center rounded-full btn-soft text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label="Discord">
                      <BrandIcon name={s} className="h-4 w-4" />
                      <ExternalLink className="absolute h-3 w-3 text-foreground/60 opacity-0 transition-opacity hover:opacity-100 focus-visible:opacity-100" />
                    </a>
                  </li>
                );
              }
              return (
                <li key={s}>
                  <span title={`${socialLabel[s]} — coming soon`} aria-label={`${socialLabel[s]} (coming soon)`} className="grid h-10 w-10 place-items-center rounded-full btn-soft text-muted-foreground">
                    <BrandIcon name={s} className="h-4 w-4" />
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
        {cols.map((c) => (
          <div key={c.t}>
            <h4 className="eyebrow mb-4">{c.t}</h4>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              {c.l.map((x) => (
                <li key={x.l}>
                  {x.to ? (
                    <Link to={x.to} className="transition-colors hover:text-foreground">{x.l}</Link>
                  ) : x.hash ? (
                    <Link to="/" hash={x.hash} className="transition-colors hover:text-foreground">{x.l}</Link>
                  ) : (
                    <span className="inline-flex items-center gap-2 text-muted-foreground/70">
                      {x.l}<span className="rounded-full border border-border px-1.5 py-px text-[10px] uppercase tracking-wider">Soon</span>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-border">
        <p className="mx-auto max-w-7xl px-6 py-6 text-xs leading-relaxed text-muted-foreground">
          © 2026 VYLO. Not affiliated with Mojang Studios or Microsoft. Minecraft is a trademark of Mojang Synergies AB.
        </p>
      </div>
    </footer>
  );
}
