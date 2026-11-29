"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useToasts } from "../Toasts";

// Shared building blocks for the Settings area, styled after Clay's
// settings pages: 13px labels, hairline dividers, border-first surfaces,
// Quarry deep-green primary buttons (brand hue; never Clay blue).

export const CLAY_BLUE = "bg-accent hover:bg-accent-dark";

export function AvatarTile({
  dataUrl, initials, size = 96, shape = "square", tone = "ink", textSize,
}: {
  dataUrl: string | null; initials: string; size?: number; shape?: "square" | "circle";
  tone?: "ink" | "teal"; textSize?: number;
}) {
  const radius = shape === "circle" ? "rounded-full" : "rounded-lg";
  if (dataUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={dataUrl} alt="" width={size} height={size} className={`${radius} object-cover`} style={{ width: size, height: size }} />;
  }
  return (
    <div
      className={`flex items-center justify-center font-semibold text-white ${radius} ${tone === "ink" ? "bg-[#16150f]" : "bg-[#0e7c86]"}`}
      style={{ width: size, height: size, fontSize: textSize ?? Math.round(size * 0.34) }}
      aria-hidden="true"
    >
      {initials}
    </div>
  );
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// Upload new picture + Delete pair, wired to an avatar API endpoint.
export function AvatarEditor({
  endpoint, dataUrl, initials, size = 96, shape = "square", tone = "ink", uploadBlue = false, align = "left",
}: {
  endpoint: string; dataUrl: string | null; initials: string; size?: number;
  shape?: "square" | "circle"; tone?: "ink" | "teal"; uploadBlue?: boolean; align?: "left" | "right";
}) {
  const router = useRouter();
  const { push } = useToasts();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    try {
      const dataUrl = await fileToDataUrl(file);
      const res = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ dataUrl }) });
      const j = await res.json().catch(() => ({}));
      if (res.ok) { push("Picture updated", ""); router.refresh(); }
      else push("Upload failed", j.error || "");
    } finally { setBusy(false); }
  }

  async function onDelete() {
    setBusy(true);
    const res = await fetch(endpoint, { method: "DELETE" });
    setBusy(false);
    if (res.ok) { push("Picture removed", ""); router.refresh(); }
    else push("Could not remove the picture", "");
  }

  const uploadCls = uploadBlue
    ? `rounded-md px-3.5 py-1.5 text-sm font-medium text-white ${CLAY_BLUE} disabled:opacity-50`
    : "rounded-md px-3.5 py-1.5 text-sm font-medium border border-[#d9d9d6] hover:bg-[#f4f4f2] disabled:opacity-50 dark:border-[#3a3a38] dark:hover:bg-[#1d1d1c]";
  return (
    <div className={`flex items-start gap-4 ${align === "right" ? "justify-between" : ""}`}>
      <AvatarTile dataUrl={dataUrl} initials={initials} size={size} shape={shape} tone={tone} />
      <div className="flex gap-2 pt-1">
        <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
        <button type="button" disabled={busy} onClick={() => inputRef.current?.click()} className={uploadCls}>Upload new picture</button>
        <button type="button" disabled={busy || !dataUrl} onClick={onDelete} className="rounded-md px-3.5 py-1.5 text-sm font-medium border border-[#d9d9d6] hover:bg-[#f4f4f2] disabled:opacity-50 dark:border-[#3a3a38] dark:hover:bg-[#1d1d1c]">Delete</button>
      </div>
    </div>
  );
}

export function FieldLabel({ children, helper }: { children: React.ReactNode; helper?: string }) {
  return (
    <div>
      <div className="text-sm font-semibold">{children}</div>
      {helper && <div className="mt-0.5 text-[13px] text-[#73726c] dark:text-[#a3a29b]">{helper}</div>}
    </div>
  );
}

// Settings form text is 13px / 500 (AUD-089): .q-app maps text-sm to 13px,
// and font-medium supplies the 500 weight the spec calls for.
export const inputCls =
  "w-full max-w-[480px] rounded-md border border-[#d9d9d6] bg-white px-2.5 py-1.5 text-sm font-medium outline-none placeholder:text-[#76746c] focus:border-accent focus:ring-2 focus:ring-accent/15 dark:border-[#3a3a38] dark:bg-[#1a1a19]";

export function IconInput({ icon, ...props }: { icon: React.ReactNode } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="relative w-full max-w-[480px]">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#73726c]">{icon}</span>
      <input {...props} className={`${inputCls} pl-9`} />
    </div>
  );
}

// Small "Label [Value v]" dropdown chip, as in Clay's Team filters.
export function SelectChip({
  label, value, options, onChange, disabled,
}: {
  label: string; value: string; options: readonly string[]; onChange: (v: string) => void; disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function onDoc(e: MouseEvent) { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);
  return (
    <div ref={ref} className="relative">
      <button
        type="button" disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 rounded-md border border-[#d9d9d6] bg-white px-2.5 py-1.5 text-[13px] hover:bg-[#f7f7f5] disabled:opacity-50 dark:border-[#3a3a38] dark:bg-[#1a1a19] dark:hover:bg-[#222221]"
      >
        <span className="text-[#73726c] dark:text-[#a3a29b]">{label}</span>
        <span className="font-medium">{value}</span>
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-[#73726c]" fill="none" stroke="currentColor" strokeWidth={2}><path d="m6 9 6 6 6-6" /></svg>
      </button>
      {open && (
        <div className="animate-pop absolute left-0 top-full z-40 mt-1.5 min-w-[160px] rounded-lg border border-line bg-white p-1 shadow-xl dark:bg-[#222221] dark:border-[#3a3a38]">
          {options.map((o) => (
            <button
              key={o} type="button"
              onClick={() => { onChange(o); setOpen(false); }}
              className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[13px] hover:bg-[#f4f4f2] dark:hover:bg-[#2c2c2b]"
            >
              <span>{o}</span>
              {o === value && (
                <svg viewBox="0 0 24 24" className="h-4 w-4 text-accent" fill="none" stroke="currentColor" strokeWidth={2.4}><path d="m5 13 4 4L19 7" /></svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function Modal({ title, onClose, children, width = "max-w-[560px]" }: {
  title: string; onClose: () => void; children: React.ReactNode; width?: string;
}) {
  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-black/40 p-4 pt-[8vh]" onClick={onClose}>
      <div className={`animate-pop w-full ${width} rounded-2xl bg-white shadow-2xl dark:bg-[#1d1d1c]`} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 pb-0 pt-4">
          <div className="text-[15px] font-semibold">{title}</div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-md p-1 text-[#73726c] hover:bg-[#f4f4f2] dark:hover:bg-[#2c2c2b]">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2}><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

export function Divider() {
  return <div className="border-t border-[#e7e7e4] dark:border-[#2c2c2b]" />;
}
