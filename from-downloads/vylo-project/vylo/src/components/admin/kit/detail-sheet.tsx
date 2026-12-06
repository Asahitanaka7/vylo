import { useEffect, useState, type ReactNode } from "react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export interface DetailTab { value: string; label: string; content: ReactNode; count?: number }

/** Right-hand detail panel with optional tabs and an action bar. */
export function DetailSheet({ open, onOpenChange, title, subtitle, badges, actions, tabs, children, wide = false }: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: ReactNode;
  subtitle?: ReactNode;
  badges?: ReactNode;
  actions?: ReactNode;
  tabs?: DetailTab[];
  children?: ReactNode;
  wide?: boolean;
}) {
  const first = tabs?.[0]?.value ?? "";
  const [tab, setTab] = useState(first);
  useEffect(() => { if (open) setTab(first); }, [open, first]);
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className={`flex w-full flex-col gap-0 overflow-hidden border-border bg-popover p-0 ${wide ? "sm:max-w-3xl" : "sm:max-w-2xl"}`}>
        <SheetHeader className="space-y-2 border-b border-border p-5 pr-12 text-left">
          <SheetTitle className="text-xl leading-tight">{title}</SheetTitle>
          {subtitle && <SheetDescription asChild><div className="text-sm text-muted-foreground">{subtitle}</div></SheetDescription>}
          {badges && <div className="flex flex-wrap items-center gap-2 pt-1">{badges}</div>}
        </SheetHeader>
        {actions && <div className="flex flex-wrap gap-2 border-b border-border px-5 py-3">{actions}</div>}
        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          {tabs && tabs.length > 0 ? (
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList className="mb-5 h-auto max-w-full flex-wrap justify-start">
                {tabs.map((t) => (
                  <TabsTrigger key={t.value} value={t.value}>
                    {t.label}
                    {t.count !== undefined && <span className="ml-1.5 rounded-full bg-muted px-1.5 text-[10px] text-muted-foreground">{t.count}</span>}
                  </TabsTrigger>
                ))}
              </TabsList>
              {tabs.map((t) => <TabsContent key={t.value} value={t.value} className="mt-0">{t.content}</TabsContent>)}
            </Tabs>
          ) : children}
        </div>
      </SheetContent>
    </Sheet>
  );
}
