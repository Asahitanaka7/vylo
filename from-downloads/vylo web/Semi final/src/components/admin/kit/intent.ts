import { useEffect } from "react";
import { useActions, useDB } from "@/lib/vlyo/store";

/**
 * Lets a page react to cross-page intents (global search results, dashboard quick actions).
 * `onOpen(id)` opens a record's detail view, `onCreate()` opens the create modal.
 */
export function useRecordIntent(module: string, handlers: { onOpen?: (id: string) => void; onCreate?: () => void }) {
  const intent = useDB((db) => db.intent);
  const { setIntent } = useActions();
  useEffect(() => {
    if (!intent || intent.module !== module) return;
    const t = setTimeout(() => {
      if (intent.action === "create") handlers.onCreate?.();
      else if (intent.id) handlers.onOpen?.(intent.id);
      setIntent(null);
    }, 50);
    return () => clearTimeout(t);
  }, [intent?.nonce]); // eslint-disable-line react-hooks/exhaustive-deps
}
