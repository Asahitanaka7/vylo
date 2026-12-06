import icon from "@/assets/vylo-icon.png.asset.json";
import { cn } from "@/lib/utils";

export function VyloMark({ className }: { className?: string }) {
  return <img src={icon.url} alt="VYLO" className={cn("h-8 w-8", className)} />;
}

export function VyloLogo({ version }: { version?: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <VyloMark />
      <span className="text-lg font-semibold tracking-[0.12em]">VYLO</span>
      {version && (
        <span className="rounded-md border border-glass-border px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
          {version}
        </span>
      )}
    </div>
  );
}
