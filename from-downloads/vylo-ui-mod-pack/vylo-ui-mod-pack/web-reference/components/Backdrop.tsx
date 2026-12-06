import sunset from "@/assets/menu-backdrop.jpg";
import lavender from "@/assets/menu-backdrop-lavender.jpg";
import { cn } from "@/lib/utils";
import { usePrefs } from "./prefs";

/** Panorama + aurora blobs + scrim + grain. Mirrors MenuBackdrop in the mod. */
export function Backdrop({ dim = false }: { dim?: boolean }) {
  const { theme } = usePrefs();
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden grain">
      {[
        { src: sunset, id: "sunset" },
        { src: lavender, id: "lavender" },
      ].map((img) => (
        <img
          key={img.id}
          src={img.src}
          alt=""
          width={1920}
          height={1088}
          className={cn(
            "absolute inset-0 h-full w-full scale-110 object-cover animate-drift transition-opacity duration-700",
            dim && "blur-md",
            theme === img.id ? (dim ? "opacity-50" : "opacity-90") : "opacity-0",
          )}
        />
      ))}
      <div className="absolute inset-0 bg-scrim" />
      <div className="absolute -left-40 top-1/3 h-[520px] w-[520px] rounded-full bg-brand-1/25 blur-[140px]" />
      <div className="absolute right-[-10%] top-[-10%] h-[620px] w-[620px] rounded-full bg-brand-3/30 blur-[160px]" />
      <div className="absolute bottom-[-20%] left-1/3 h-[480px] w-[680px] rounded-full bg-brand-2/20 blur-[160px]" />
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-background to-transparent" />
      {dim && <div className="absolute inset-0 bg-background/55" />}
    </div>
  );
}
