"use client";
import { createContext, useCallback, useContext, useState } from "react";

interface Toast { id: number; title: string; body?: string }
const ToastCtx = createContext<{ push: (title: string, body?: string) => void }>({ push: () => {} });
export const useToasts = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((title: string, body?: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, title, body }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 5000);
  }, []);
  return (
    <ToastCtx.Provider value={{ push }}>
      {children}
      <div className="fixed bottom-4 right-4 z-[90] flex w-80 flex-col gap-2">
        {toasts.map((t) => (
          <div key={t.id} className="animate-toast-in rounded-2xl bg-ink px-4 py-3 text-white shadow-xl">
            <div className="text-sm font-semibold">{t.title}</div>
            {t.body && <div className="mt-0.5 text-xs text-white/75">{t.body}</div>}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
