import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export const vyloButton = cva(
  "group relative inline-flex select-none items-center gap-3 font-semibold transition-all duration-200 ease-[var(--ease-out)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 active:scale-[0.98]",
  {
    variants: {
      variant: {
        cta: "bg-gradient-cta text-primary-foreground shadow-glow hover:brightness-110 hover:-translate-y-0.5",
        glass: "glass text-foreground hover:bg-accent/70 hover:border-foreground/20",
        ghost: "text-muted-foreground hover:text-foreground hover:bg-accent/50",
        icon: "glass justify-center text-muted-foreground hover:text-foreground hover:border-foreground/20",
      },
      size: {
        xl: "h-16 rounded-2xl px-6 text-lg",
        lg: "h-14 rounded-2xl px-5 text-base",
        md: "h-11 rounded-xl px-4 text-sm",
        sm: "h-9 rounded-lg px-3 text-sm",
        icon: "h-11 w-11 rounded-xl",
      },
    },
    defaultVariants: { variant: "glass", size: "md" },
  },
);

type Props = ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof vyloButton>;

export function VyloButton({ className, variant, size, ...props }: Props) {
  return <button className={cn(vyloButton({ variant, size }), className)} {...props} />;
}
