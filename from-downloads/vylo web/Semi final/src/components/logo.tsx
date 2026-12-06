import { useEffect, useState, useRef } from "react";
import logoAsset from "@/assets/vlyo_butterfly_logo.webp.asset.json";
// VLYO butterfly logo, drawn from the brand's own artwork. Inherits colour via currentColor.
const BUTTERFLY =
  "M228.50,39.61 C229.03,40.11 228.99,41.02 229.00,41.75 C229.11,50.67 229.17,59.59 228.86,68.50 C228.82,69.87 228.09,71.14 227.94,72.50 C227.39,77.48 227.51,82.54 226.78,87.50 C225.76,94.39 224.27,101.22 222.67,108.00 C221.84,111.56 220.75,115.06 219.51,118.50 C218.46,121.41 217.12,124.20 215.81,127.00 C214.83,129.12 213.84,131.24 212.65,133.25 C211.27,135.58 209.94,137.99 208.13,140.00 C204.86,143.62 201.38,147.10 197.50,150.05 C195.36,151.68 192.80,152.74 190.25,153.60 C187.01,154.68 183.62,155.27 180.25,155.81 C179.02,156.01 177.74,155.98 176.50,155.81 C172.97,155.34 169.54,154.28 166.00,153.92 C165.19,153.83 164.42,154.31 163.62,154.50 C163.59,154.92 163.35,155.38 163.53,155.75 C166.05,160.85 170.38,165.21 171.65,170.75 C172.52,174.55 170.79,178.54 169.60,182.25 C168.19,186.61 166.06,190.70 163.92,194.75 C162.60,197.25 161.06,199.66 159.25,201.84 C155.23,206.68 150.95,211.30 146.50,215.75 C144.46,217.79 142.13,219.51 139.84,221.25 C138.62,222.17 137.39,223.10 136.00,223.72 C135.23,224.07 134.33,224.24 133.50,224.09 C132.89,223.98 132.36,223.51 132.01,223.00 C131.15,221.77 130.41,220.43 129.94,219.00 C128.07,213.32 126.44,207.56 125.02,201.75 C124.09,197.96 123.43,194.11 122.90,190.25 C122.73,189.01 122.64,187.72 122.90,186.50 C123.10,185.58 123.62,184.72 124.25,184.03 C132.88,174.62 142.56,166.14 150.64,156.25 C152.24,154.29 152.39,151.48 152.87,149.00 C153.08,147.93 152.94,146.80 152.67,145.75 C152.23,144.00 151.75,142.19 150.75,140.68 C149.56,138.91 147.95,137.42 146.25,136.11 C145.07,135.21 143.65,134.64 142.25,134.15 C140.88,133.67 139.45,133.23 138.00,133.23 C136.47,133.23 134.95,133.67 133.50,134.15 C132.18,134.59 130.89,135.18 129.75,135.97 C127.21,137.73 125.23,140.30 122.50,141.77 C121.75,142.17 120.70,141.69 120.00,141.21 C117.71,139.64 116.12,137.14 113.72,135.75 C111.45,134.43 108.85,133.59 106.25,133.24 C104.74,133.03 103.20,133.64 101.75,134.11 C100.43,134.54 99.12,135.09 98.00,135.90 C96.34,137.10 94.56,138.33 93.50,140.08 C92.15,141.74 91.07,143.24 90.00,144.61 C88.93,145.98 87.74,147.24 86.50,148.41 C85.26,149.58 83.93,150.65 82.50,151.64 C81.07,152.63 79.57,153.51 78.00,154.32 C76.43,155.13 74.79,155.83 73.00,156.49 C71.21,157.15 69.33,157.70 67.50,158.20 C65.67,158.70 63.77,159.11 62.00,159.47 C60.23,159.83 58.42,160.10 56.75,160.32 C55.08,160.54 53.41,160.66 51.75,160.70 C50.08,160.74 48.44,160.68 46.75,160.56 C46.59,160.55 46.43,160.53 46.25,160.50 C45.22,160.30 44.22,159.94 43.25,159.44 C42.28,158.94 41.38,158.31 40.50,157.56 C39.62,156.81 38.80,155.94 38.00,155.00 C37.20,154.06 36.48,153.00 35.75,151.87 C35.02,150.74 34.37,149.53 33.75,148.26 C33.13,146.99 32.59,145.67 32.00,144.31 C31.41,142.95 30.89,141.53 30.37,140.07 C29.85,138.61 29.41,137.10 29.00,135.55 C28.59,134.00 28.26,132.41 28.00,130.79 C27.74,129.17 27.56,127.52 27.44,125.86 C27.32,124.20 27.27,122.53 27.29,120.85 C27.31,119.17 27.41,117.50 27.57,115.82 C27.73,114.14 27.97,112.47 28.29,110.81 C28.61,109.15 29.01,107.51 29.49,105.90 C29.97,104.29 30.53,102.74 31.18,101.25 C31.83,99.76 32.56,98.33 33.37,96.98 C34.18,95.63 35.07,94.36 36.04,93.19 C37.01,92.02 38.06,90.95 39.18,89.98 C40.30,89.01 41.49,88.16 42.76,87.44 C44.03,86.72 45.36,86.14 46.75,85.73 C46.96,85.67 47.18,85.64 47.38,85.63 C47.58,85.62 47.79,85.65 47.98,85.71 C48.13,85.76 48.29,85.84 48.43,85.94 C49.07,86.42 49.70,87.00 50.37,87.68 C51.04,88.36 51.69,89.12 52.37,89.98 C53.05,90.84 53.71,91.78 54.39,92.80 C54.68,93.23 54.98,93.66 55.28,94.10 C55.58,94.54 55.88,94.98 56.18,95.42 C56.48,95.86 56.76,96.28 57.02,96.68 C57.28,97.08 57.50,97.45 57.68,97.78 C57.86,98.11 57.98,98.40 58.04,98.65 C58.10,98.90 58.10,99.13 58.03,99.31";
const SPARK = "M122,34 C124,47 129,54 146,58.5 C129,63 124,70 122,83 C120,70 115,63 98,58.5 C115,54 120,47 122,34 Z";

export function LogoMark({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="12 30 222 200" fill="currentColor" className={className} aria-hidden="true">
      <path d={BUTTERFLY} />
      <path d={SPARK} />
    </svg>
  );
}

/** The user's pink→purple gradient butterfly, exactly as supplied. */
export function GradientMark({ className = "h-5 w-5" }: { className?: string }) {
  const [id] = useState(() => Math.random().toString(36).slice(2));
  return (
    <svg viewBox="12 30 222 200" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`w${id}`} gradientUnits="userSpaceOnUse" x1="20" y1="40" x2="226" y2="228">
          <stop offset="0" stopColor="#FF8FD6" />
          <stop offset="0.5" stopColor="#C77DFF" />
          <stop offset="1" stopColor="#7B4DE0" />
        </linearGradient>
        <linearGradient id={`s${id}`} gradientUnits="userSpaceOnUse" x1="98" y1="34" x2="146" y2="83">
          <stop offset="0" stopColor="#FFC6EE" />
          <stop offset="1" stopColor="#D79BFF" />
        </linearGradient>
      </defs>
      <path d={BUTTERFLY} fill={`url(#w${id})`} />
      <path d={SPARK} fill={`url(#s${id})`} />
    </svg>
  );
}

/** Bare logo, no box: the user's soft-gradient butterfly with a shape-following glow.
 * Falls back to the inline SVG when the packaged webp asset is unavailable (e.g. missing local file).
 * After hydration it checks whether the image already failed to load (SSR case) and swaps immediately. */
export function BrandLogo({ size = "md" }: { size?: "sm" | "md" | "lg" | "xl" }) {
  const cls = { sm: "h-7 w-7", md: "h-9 w-9", lg: "h-24 w-24", xl: "h-44 w-44 md:h-56 md:w-56" }[size];
  const glow = size === "lg" || size === "xl" ? "logo-glow-lg" : "logo-glow";
  const [failed, setFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const img = imgRef.current;
    if (!img) return;
    // If the image already failed to load (common with SSR-hydrated imgs pointing at a 404),
    // swap to the SVG fallback immediately instead of waiting for an onError that will never fire.
    if (img.complete && img.naturalWidth === 0) {
      setFailed(true);
      return;
    }
    // Also guard against late failures for images still loading.
    const onFail = () => setFailed(true);
    img.addEventListener("error", onFail);
    return () => img.removeEventListener("error", onFail);
  }, []);

  if (failed) {
    return (
      <span className={`${cls} ${glow} shrink-0 select-none`} aria-hidden="true">
        <GradientMark className="h-full w-full" />
      </span>
    );
  }

  return (
    <img
      ref={imgRef}
      src={logoAsset.url}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={`${cls} ${glow} shrink-0 select-none object-contain`}
      onError={() => setFailed(true)}
    />
  );
}
