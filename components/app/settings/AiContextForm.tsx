"use client";
import { useRef, useState } from "react";
import { CLAY_BLUE, inputCls } from "./controls";
import { useToasts } from "../Toasts";

// Settings > AI context (Clay's Knowledge Hub surface, adapted): the
// workspace website plus free-text business context, persisted on the
// workspace and used by the platform's AI features.
// AUD-208: Clay's card carries a file drop zone ("Drop files or browse",
// PDF/DOC/PPT), an "or import from" row (Notion / Drive / GitHub — BLOCKED:
// needs OAuth provider connections, not built tonight) and a full-width
// blue "Continue ->" button. The drop zone is built here: files attach as
// metadata (name/size/type) via PATCH /api/settings/workspace; contents are
// not stored. The claymation-landscape backdrop Clay shows behind the card
// is not built: no matching asset exists in the repo (AUD-209, owner asset
// decision, same class as AUD-005 IMG-3).
type AttachedFile = { name: string; size: number; type: string };

const ACCEPT = ".pdf,.doc,.docx,.ppt,.pptx,.txt,.md,.csv";
const MAX_FILES = 10;
const MAX_BYTES = 10 * 1024 * 1024;

function parseFiles(raw: string): AttachedFile[] {
  try {
    const v = JSON.parse(raw);
    if (!Array.isArray(v)) return [];
    return v.filter((f) => f && typeof f.name === "string" && typeof f.size === "number");
  } catch { return []; }
}

function fmtSize(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export default function AiContextForm({ website, context, files }: { website: string; context: string; files: string }) {
  const { push } = useToasts();
  const [site, setSite] = useState(website);
  const [text, setText] = useState(context);
  const [attached, setAttached] = useState<AttachedFile[]>(() => parseFiles(files));
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const dirty =
    site.trim() !== website ||
    text.trim() !== context ||
    JSON.stringify(attached) !== JSON.stringify(parseFiles(files));

  function addFiles(list: FileList | File[]) {
    const next = [...attached];
    for (const f of Array.from(list)) {
      if (next.length >= MAX_FILES) { push("Too many files", `Up to ${MAX_FILES} context files.`); break; }
      if (f.size > MAX_BYTES) { push("File too large", `${f.name} is over 10 MB.`); continue; }
      if (next.some((a) => a.name === f.name && a.size === f.size)) continue;
      next.push({ name: f.name, size: f.size, type: f.type });
    }
    setAttached(next);
  }

  async function save() {
    setSaving(true);
    const res = await fetch("/api/settings/workspace", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ aiWebsite: site, aiContext: text, aiFiles: attached }),
    });
    const j = await res.json().catch(() => ({}));
    setSaving(false);
    if (res.ok) { push("Saved", "AI context updated."); }
    else push("Save failed", j.error || "");
  }

  return (
    <div className="mx-auto max-w-[460px] pt-6">
      <div className="rounded-xl border border-[#e5e5e2] bg-white px-6 py-7 text-center dark:border-[#2c2c2a] dark:bg-[#1a1a19]">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eef4ea] text-[#0a7a44] dark:bg-[#1d2b1d]">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l1.8 4.7L18.5 9l-4.7 1.8L12 15.5l-1.8-4.7L5.5 9l4.7-1.3L12 3z" /><path d="M19 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z" /></svg>
        </div>
        <h1 className="mt-4 text-[22px] font-semibold tracking-tight">BeeBlast works better when it knows your business</h1>
        <p className="mx-auto mt-2 max-w-[400px] text-sm text-[#73726c] dark:text-[#a3a29b]">
          Add a website, upload files, or connect an app to draft details about your strategy, customers, and products.
        </p>
        <div className="mt-6 text-left">
          <label className="block">
            <span className="text-sm font-medium">Company website</span>
            <span className="relative mt-1.5 block">
              <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a3a29b]" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.6 3.9 5.7 3.9 9s-1.4 6.4-3.9 9c-2.5-2.6-3.9-5.7-3.9-9S9.5 5.6 12 3z" /></svg>
              <input value={site} onChange={(e) => setSite(e.target.value)} placeholder="https://company.com" style={{ paddingLeft: 36 }} className={`${inputCls} max-w-none`} />
            </span>
          </label>

          <div className="mt-5 flex items-center gap-3 text-xs text-[#73726c] dark:text-[#a3a29b]" aria-hidden="true">
            <span className="h-px flex-1 bg-[#e5e5e2] dark:bg-[#2c2c2a]" />
            <span>or add context</span>
            <span className="h-px flex-1 bg-[#e5e5e2] dark:bg-[#2c2c2a]" />
          </div>

          <div
            role="button" tabIndex={0}
            onClick={() => fileRef.current?.click()}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fileRef.current?.click(); } }}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files); }}
            className={`mt-5 flex cursor-pointer items-center gap-3 rounded-lg border border-dashed px-4 py-4 text-left ${dragging ? "border-[#0a7a44] bg-[#eef4ea] dark:bg-[#1d2b1d]" : "border-[#d9d9d6] hover:border-[#0a7a44] dark:border-[#3a3a38]"}`}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-[#73726c]" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M12 16V4m0 0L7 9m5-5l5 5" /><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" /></svg>
            <span>
              <span className="block text-sm font-medium">Drop files or <span className="text-[#0a7a44] underline">browse</span></span>
              <span className="block text-xs text-[#73726c] dark:text-[#a3a29b]">PDF, DOC, PPT and more</span>
            </span>
            <input ref={fileRef} type="file" accept={ACCEPT} multiple className="hidden" onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ""; }} />
          </div>

          {attached.length > 0 && (
            <ul className="mt-3 space-y-2">
              {attached.map((f) => (
                <li key={`${f.name}-${f.size}`} className="flex items-center gap-2 rounded-lg border border-[#e5e5e2] bg-white px-3 py-2 text-sm dark:border-[#2c2c2a] dark:bg-[#1a1a19]">
                  <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-[#73726c]" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" /></svg>
                  <span className="min-w-0 flex-1 truncate" title={f.name}>{f.name}</span>
                  <span className="shrink-0 text-xs text-[#73726c]">{fmtSize(f.size)}</span>
                  <button type="button" aria-label={`Remove ${f.name}`} onClick={() => setAttached(attached.filter((a) => !(a.name === f.name && a.size === f.size)))} className="shrink-0 rounded px-1 text-[#73726c] hover:text-black dark:hover:text-white">×</button>
                </li>
              ))}
            </ul>
          )}

          <label className="mt-5 block">
            <span className="text-sm font-medium">About your business</span>
            <textarea
              value={text} onChange={(e) => setText(e.target.value)} rows={6}
              placeholder="What you sell, who you sell to, and what a good lead looks like."
              className="mt-1.5 w-full rounded-lg border border-[#d9d9d6] bg-white px-3 py-2 text-sm outline-none placeholder:text-[#a3a29b] focus:border-[#0a7a44] focus:ring-2 focus:ring-[#0a7a44]/20 dark:border-[#3a3a38] dark:bg-[#1a1a19]"
            />
          </label>
          <button
            type="button" onClick={save} disabled={saving}
            className={`mt-5 w-full rounded-lg px-4 py-2.5 text-sm font-medium text-white ${CLAY_BLUE} disabled:cursor-not-allowed disabled:opacity-50`}
          >
            {saving ? "Saving…" : "Continue →"}
          </button>
        </div>
      </div>
    </div>
  );
}
