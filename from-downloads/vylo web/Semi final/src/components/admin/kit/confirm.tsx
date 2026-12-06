import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { btnPrimary, btnSoft, textareaCls } from "../ui";

export interface ConfirmOptions {
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  destructive?: boolean;
  /** Ask for a short reason / note before confirming. */
  input?: { label: string; placeholder?: string; required?: boolean; initial?: string };
  onConfirm: (input: string) => void;
}

const Ctx = createContext<((o: ConfirmOptions) => void) | null>(null);

/** Shared confirmation dialog. Use `const confirm = useConfirm(); confirm({...})`. */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [opts, setOpts] = useState<ConfirmOptions | null>(null);
  const [text, setText] = useState("");
  const open = useCallback((o: ConfirmOptions) => { setText(o.input?.initial ?? ""); setOpts(o); }, []);
  const disabled = Boolean(opts?.input?.required && !text.trim());
  return (
    <Ctx.Provider value={open}>
      {children}
      <AlertDialog open={opts !== null} onOpenChange={(o) => { if (!o) setOpts(null); }}>
        <AlertDialogContent className="border-border bg-popover">
          <AlertDialogHeader>
            <AlertDialogTitle>{opts?.title}</AlertDialogTitle>
            {opts?.description && <AlertDialogDescription asChild><div className="text-sm text-muted-foreground">{opts.description}</div></AlertDialogDescription>}
          </AlertDialogHeader>
          {opts?.input && (
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-muted-foreground">{opts.input.label}{opts.input.required ? " *" : ""}</span>
              <textarea autoFocus className={textareaCls} placeholder={opts.input.placeholder} value={text} onChange={(e) => setText(e.target.value)} />
            </label>
          )}
          <AlertDialogFooter className="gap-2">
            <Button variant="ghost" className={btnSoft} onClick={() => setOpts(null)}>Cancel</Button>
            <Button
              variant={opts?.destructive ? "destructive" : "ghost"}
              className={opts?.destructive ? "h-10 rounded-xl px-4" : btnPrimary}
              disabled={disabled}
              onClick={() => { const o = opts; setOpts(null); o?.onConfirm(text.trim()); }}
            >
              {opts?.confirmLabel ?? "Confirm"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Ctx.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useConfirm must be used inside <ConfirmProvider>");
  return ctx;
}
