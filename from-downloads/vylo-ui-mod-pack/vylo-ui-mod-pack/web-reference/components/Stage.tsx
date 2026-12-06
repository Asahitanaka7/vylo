import { useEffect, useState, type ReactNode } from "react";

/**
 * Renders a screen at a fixed 1920×1080 "game window" and scales it to fit,
 * so the preview matches the handoff spec at any browser size.
 */
export function Stage({ children }: { children: ReactNode }) {
  const [scale, setScale] = useState<number | null>(null);

  useEffect(() => {
    const fit = () => setScale(Math.min(window.innerWidth / 1920, window.innerHeight / 1080));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  return (
    <div className="fixed inset-0 overflow-hidden bg-background">
      <div
        className="absolute left-1/2 top-1/2 h-[1080px] w-[1920px] overflow-hidden transition-opacity duration-300"
        style={{
          transform: `translate(-50%, -50%) scale(${scale ?? 1})`,
          opacity: scale == null ? 0 : 1,
        }}
      >
        {children}
      </div>
    </div>
  );
}
