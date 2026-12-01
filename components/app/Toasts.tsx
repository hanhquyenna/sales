"use client";
import { createContext, useCallback, useContext, useState } from "react";

// BF-07: toasts can carry one action (e.g. Undo after a row delete).
// Action toasts stay up 10s instead of 5s so the action is reachable.
interface ToastAction { label: string; onClick: () => void }
interface Toast { id: number; title: string; body?: string; action?: ToastAction }
const ToastCtx = createContext<{ push: (title: string, body?: string, action?: ToastAction) => void }>({ push: () => {} });
export const useToasts = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((title: string, body?: string, action?: ToastAction) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, title, body, action }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), action ? 10000 : 5000);
  }, []);
  return (
    <ToastCtx.Provider value={{ push }}>
      {children}
      <div className="fixed bottom-4 right-4 z-[90] flex w-80 flex-col gap-2">
        {toasts.map((t) => (
          <div key={t.id} className="animate-toast-in rounded-2xl bg-ink px-4 py-3 text-white shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-semibold">{t.title}</div>
                {t.body && <div className="mt-0.5 text-xs text-white/75">{t.body}</div>}
              </div>
              {t.action && (
                <button
                  onClick={() => { t.action!.onClick(); setToasts((x) => x.filter((y) => y.id !== t.id)); }}
                  className="shrink-0 rounded-md bg-white px-2.5 py-1 text-xs font-semibold text-ink hover:bg-white/90"
                >
                  {t.action.label}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
