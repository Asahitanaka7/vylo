import {
  siApple,
  siLinux,
  siAndroid,
  siDiscord,
  siYoutube,
  siX,
  siInstagram,
  siTiktok,
  siGithub,
  siModrinth,
  siCurseforge,
} from "simple-icons";

type SimpleIcon = { title: string; path: string };

// Windows logo isn't shipped by simple-icons; four-pane mark drawn on the same 24x24 grid.
const siWindows: SimpleIcon = {
  title: "Windows",
  path: "M0 3.45 9.75 2.1v9.45H0zm10.95-1.5L24 0v11.4H10.95zM0 12.6h9.75v9.45L0 20.7zm10.95 0H24V24l-13.05-1.8z",
};

export const brand = {
  windows: siWindows,
  apple: siApple as SimpleIcon,
  linux: siLinux as SimpleIcon,
  android: siAndroid as SimpleIcon,
  discord: siDiscord as SimpleIcon,
  youtube: siYoutube as SimpleIcon,
  x: siX as SimpleIcon,
  instagram: siInstagram as SimpleIcon,
  tiktok: siTiktok as SimpleIcon,
  github: siGithub as SimpleIcon,
  modrinth: siModrinth as SimpleIcon,
  curseforge: siCurseforge as SimpleIcon,
} as const;

export type BrandName = keyof typeof brand;

export function BrandIcon({ name, className = "h-5 w-5" }: { name: BrandName; className?: string }) {
  const icon = brand[name];
  return (
    <svg role="img" viewBox="0 0 24 24" fill="currentColor" className={className} aria-label={icon.title}>
      <title>{icon.title}</title>
      <path d={icon.path} />
    </svg>
  );
}
