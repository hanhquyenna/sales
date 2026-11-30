"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToasts } from "../Toasts";

const OPTIONS = [
  { value: "standard", label: "Standard", helper: "Default light theme" },
  { value: "system", label: "System", helper: "Follow system preference" },
  { value: "dark", label: "Dark", helper: "Dark mode theme" },
];

export default function AppearanceClient({ theme }: { theme: string }) {
  const router = useRouter();
  const { push } = useToasts();
  const [current, setCurrent] = useState(theme);
  const [busy, setBusy] = useState(false);

  async function pick(value: string) {
    if (value === current || busy) return;
    setBusy(true);
    setCurrent(value);
    const res = await fetch("/api/settings/account", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ theme: value }),
    });
    setBusy(false);
    if (res.ok) router.refresh();
    else { setCurrent(theme); push("Could not save the theme", ""); }
  }

  return (
    <div>
      <h1 className="text-[26px] font-semibold tracking-tight">Appearance</h1>
      <div className="mt-7">
        <div className="text-sm font-semibold">Theme</div>
        <div className="mt-3 space-y-3">
          {OPTIONS.map((o) => {
            const selected = current === o.value;
            return (
              <button
                key={o.value} type="button" disabled={busy} onClick={() => pick(o.value)}
                className="flex items-start gap-3 text-left"
                role="radio" aria-checked={selected}
              >
                <span className={`mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-2 ${selected ? "border-[#0a7a44]" : "border-[#c9c9c6] dark:border-[#4a4a48]"}`}>
                  {selected && <span className="h-[9px] w-[9px] rounded-full bg-[#0a7a44]" />}
                </span>
                <span>
                  <span className="block text-sm font-medium">{o.label}</span>
                  <span className="block text-[13px] text-[#73726c] dark:text-[#a3a29b]">{o.helper}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
