"use client";
import { useEffect, useRef, useState } from "react";
import { CLAY_BLUE, inputCls } from "./controls";
import { useToasts } from "../Toasts";
import type { AiSection } from "@/lib/ai-context-draft";

// Settings > AI context (Clay's Knowledge Hub surface, adapted).
// AUD-208: the empty-state card (website + "or add context" divider +
// drop zone + About + full-width "Continue ->").
// AUD-261/224: Continue no longer just saves — it DRAFTS, Clay's way:
// website in -> "Learning your business..." -> "Your draft is ready" ->
// the filled Knowledge Hub: the five sections (Company Description,
// Ideal Customer Profile, Buyer Personas, Interest Signals, End Market)
// each with a ⋯ menu + Edit button opening one markdown "Section body"
// textarea, and an attribution footer that flips from "Edited by
// BeeBlast · Based on your website" to "Edited by you · Based on your
// edits" after a manual save. File contents: readable text files
// (.txt/.md/.csv) are read into the context; PDF/DOC/PPT stay
// metadata-only (the UI says so) — AUD-261's "store contents or drop
// the drop zone" is met for the formats we can read. The claymation
// backdrop is not built (AUD-209, owner asset decision) and the
// "or import from" row is not built (needs OAuth provider connections).
type AttachedFile = { name: string; size: number; type: string; content?: string };

const ACCEPT = ".pdf,.doc,.docx,.ppt,.pptx,.txt,.md,.csv";
const TEXT_TYPES = [".txt", ".md", ".csv"];
const MAX_FILES = 10;
const MAX_BYTES = 10 * 1024 * 1024;

const DRAFT_STEPS = ["Analyzing", "Defining ICP", "Mapping buyers", "Finding buying signals"];

function parseFiles(raw: string): AttachedFile[] {
  try {
    const v = JSON.parse(raw);
    if (!Array.isArray(v)) return [];
    return v.filter((f) => f && typeof f.name === "string" && typeof f.size === "number");
  } catch { return []; }
}

function parseSections(raw: string): AiSection[] {
  try {
    const v = JSON.parse(raw);
    if (!Array.isArray(v)) return [];
    return v.filter((s) => s && typeof s.title === "string" && typeof s.body === "string")
      .map((s) => ({ id: typeof s.id === "string" ? s.id : s.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"), title: s.title, body: s.body, source: s.source === "edited" ? "edited" as const : "draft" as const, custom: s.custom === true, updatedAt: typeof s.updatedAt === "string" ? s.updatedAt : new Date().toISOString() }));
  } catch { return []; }
}

function fmtSize(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function fmtDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

// The edit modal lives at module level on purpose: defined inside the
// form component it gets a new identity on every render, React remounts
// it on each keystroke, and the textarea loses focus after one character
// (found in verification: a section "edit" saved a single character).
function EditModal({ section, body, setBody, onCancel, onSave }: { section: AiSection; body: string; setBody: (v: string) => void; onCancel: () => void; onSave: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onCancel}>
      <div className="w-full max-w-[520px] rounded-xl bg-white p-6 shadow-xl dark:bg-[#1a1a19]" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-base font-semibold">Edit {section.title} · Manual edit · Attributed to you</h2>
        <label className="mt-4 block">
          <span className="text-sm font-medium">Section body</span>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={10} className="mt-1.5 w-full rounded-lg border border-[#d9d9d6] bg-white px-3 py-2 text-sm outline-none placeholder:text-[#a3a29b] focus:border-[#0a7a44] focus:ring-2 focus:ring-[#0a7a44]/20 dark:border-[#3a3a38] dark:bg-[#1a1a19]" />
        </label>
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="rounded-lg border border-[#d9d9d6] px-4 py-2 text-sm font-medium dark:border-[#3a3a38]">Cancel</button>
          <button type="button" onClick={onSave} className={`rounded-lg px-4 py-2 text-sm font-medium text-white ${CLAY_BLUE}`}>Save changes</button>
        </div>
      </div>
    </div>
  );
}

function domainOf(site: string): string {
  try { return new URL(/^https?:\/\//i.test(site) ? site : `https://${site}`).hostname.replace(/^www\./, ""); } catch { return site.replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0]; }
}

export default function AiContextForm({ website, context, files, sections: sectionsRaw }: { website: string; context: string; files: string; sections: string }) {
  const { push } = useToasts();
  const [site, setSite] = useState(website);
  const [text, setText] = useState(context);
  const [attached, setAttached] = useState<AttachedFile[]>(() => parseFiles(files));
  const [sections, setSections] = useState<AiSection[]>(() => parseSections(sectionsRaw));
  const [phase, setPhase] = useState<"empty" | "learning" | "ready" | "filled">(parseSections(sectionsRaw).length > 0 ? "filled" : "empty");
  const [stepIdx, setStepIdx] = useState(0);
  const [draftNote, setDraftNote] = useState("");
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [editing, setEditing] = useState<AiSection | null>(null);
  const [editBody, setEditBody] = useState("");
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newBody, setNewBody] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const aboutRef = useRef<HTMLTextAreaElement>(null);

  const customCount = sections.filter((s) => s.custom).length;
  const dirty =
    site.trim() !== website ||
    text.trim() !== context ||
    JSON.stringify(attached) !== JSON.stringify(parseFiles(files));

  useEffect(() => {
    if (!openMenu) return;
    const close = () => setOpenMenu(null);
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [openMenu]);

  // Learning-step progress: advance one step every ~700ms while the
  // draft request is in flight, so the steps are visible even though
  // our draft is fast (Clay takes ~90s; ours reads the site directly).
  useEffect(() => {
    if (phase !== "learning") return;
    setStepIdx(0);
    const t = setInterval(() => setStepIdx((i) => Math.min(i + 1, DRAFT_STEPS.length - 1)), 700);
    return () => clearInterval(t);
  }, [phase]);

  async function addFiles(list: FileList | File[]) {
    const next = [...attached];
    for (const f of Array.from(list)) {
      if (next.length >= MAX_FILES) { push("Too many files", `Up to ${MAX_FILES} context files.`); break; }
      if (f.size > MAX_BYTES) { push("File too large", `${f.name} is over 10 MB.`); continue; }
      if (next.some((a) => a.name === f.name && a.size === f.size)) continue;
      const row: AttachedFile = { name: f.name, size: f.size, type: f.type };
      if (TEXT_TYPES.some((ext) => f.name.toLowerCase().endsWith(ext))) {
        try { row.content = (await f.text()).slice(0, 20_000); } catch { /* contents stay unread; metadata still attaches */ }
      }
      next.push(row);
    }
    setAttached(next);
  }

  async function saveSections(next: AiSection[]) {
    const res = await fetch("/api/settings/workspace", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ aiSections: next }),
    });
    if (!res.ok) throw new Error("Save failed");
    setSections(next);
  }

  async function runDraft() {
    if (!site.trim() && !text.trim() && attached.filter((a) => a.content).length === 0) {
      push("Nothing to draft from", "Add a website or describe your business first.");
      return;
    }
    setBusy(true);
    setDraftNote("");
    setPhase("learning");
    try {
      // Persist the sources first (website, about, attached files incl.
      // their contents) so a reload after the first draft lands on the
      // same filled state — files included, not just the sections.
      const saveRes = await fetch("/api/settings/workspace", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aiWebsite: site, aiContext: text, aiFiles: attached }),
      });
      if (!saveRes.ok) throw new Error("Save failed");
      const res = await fetch("/api/settings/ai-context/draft", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ website: site, about: text, fileTexts: attached.map((a) => a.content).filter(Boolean) }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || "Draft failed");
      const next = parseSections(JSON.stringify(j.sections || []));
      setSections(next);
      if (j.reachable === false && site.trim()) setDraftNote(`We couldn't reach ${domainOf(site)}, so this draft is based on what you told us — review it carefully.`);
      setPhase("ready");
    } catch (e) {
      setPhase(sections.length > 0 ? "filled" : "empty");
      push("Draft failed", e instanceof Error ? e.message : "Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function saveWebsiteAndRedraft() {
    // runDraft persists the sources (website/about/files) before drafting.
    await runDraft();
  }

  async function saveEdit() {
    if (!editing) return;
    const next = sections.map((s) => s.id === editing.id ? { ...s, body: editBody, source: "edited" as const, updatedAt: new Date().toISOString() } : s);
    try {
      await saveSections(next);
      setEditing(null);
      push("Saved", `"${editing.title}" updated.`);
    } catch { push("Save failed", "Try again."); }
  }

  async function deleteSection(id: string) {
    const next = sections.filter((s) => s.id !== id);
    try { await saveSections(next); push("Section removed", ""); } catch { push("Save failed", "Try again."); }
  }

  async function addCustomSection() {
    if (!newTitle.trim() || !newBody.trim()) { push("Title and body needed", "Give the section a title and some text."); return; }
    const section: AiSection = { id: `custom-${Date.now()}`, title: newTitle.trim().slice(0, 100), body: newBody.trim().slice(0, 5000), source: "edited", custom: true, updatedAt: new Date().toISOString() };
    try {
      await saveSections([...sections, section]);
      setAdding(false); setNewTitle(""); setNewBody("");
      push("Section added", `"${section.title}" added to your Knowledge Hub.`);
    } catch { push("Save failed", "Try again."); }
  }

  const dropZone = (
    <>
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
          <span className="block text-xs text-[#73726c] dark:text-[#a3a29b]">PDF, DOC, PPT and more — text files (.txt, .md, .csv) are read into your context; other formats are listed for now</span>
        </span>
        <input ref={fileRef} type="file" accept={ACCEPT} multiple className="hidden" onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ""; }} />
      </div>
      {attached.length > 0 && (
        <ul className="mt-3 space-y-2">
          {attached.map((f) => (
            <li key={`${f.name}-${f.size}`} className="flex items-center gap-2 rounded-lg border border-[#e5e5e2] bg-white px-3 py-2 text-sm dark:border-[#2c2c2a] dark:bg-[#1a1a19]">
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-[#73726c]" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" /></svg>
              <span className="min-w-0 flex-1 truncate" title={f.name}>{f.name}</span>
              <span className="shrink-0 text-xs text-[#73726c]">{f.content ? "Read into context · " : ""}{fmtSize(f.size)}</span>
              <button type="button" aria-label={`Remove ${f.name}`} onClick={() => setAttached(attached.filter((a) => !(a.name === f.name && a.size === f.size)))} className="shrink-0 rounded px-1 text-[#73726c] hover:text-black dark:hover:text-white">×</button>
            </li>
          ))}
        </ul>
      )}
    </>
  );

  const websiteField = (
    <label className="block">
      <span className="text-sm font-medium">Company website</span>
      <span className="relative mt-1.5 block">
        <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a3a29b]" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.6 3.9 5.7 3.9 9s-1.4 6.4-3.9 9c-2.5-2.6-3.9-5.7-3.9-9S9.5 5.6 12 3z" /></svg>
        <input value={site} onChange={(e) => setSite(e.target.value)} placeholder="https://company.com" style={{ paddingLeft: 36 }} className={`${inputCls} max-w-none`} />
      </span>
    </label>
  );

  const aboutField = (
    <label className="mt-5 block">
      <span className="text-sm font-medium">About your business</span>
      <textarea
        ref={aboutRef}
        value={text} onChange={(e) => setText(e.target.value)} rows={6}
        placeholder="What you sell, who you sell to, and what a good lead looks like."
        className="mt-1.5 w-full rounded-lg border border-[#d9d9d6] bg-white px-3 py-2 text-sm outline-none placeholder:text-[#a3a29b] focus:border-[#0a7a44] focus:ring-2 focus:ring-[#0a7a44]/20 dark:border-[#3a3a38] dark:bg-[#1a1a19]"
      />
    </label>
  );

  // ---- Learning state (Clay: "Learning your business...") ----
  if (phase === "learning") {
    return (
      <div className="mx-auto max-w-[460px] pt-6">
        <div className="rounded-xl border border-[#e5e5e2] bg-white px-6 py-7 text-center dark:border-[#2c2c2a] dark:bg-[#1a1a19]">
          <h1 className="text-[22px] font-semibold tracking-tight">Learning your business…</h1>
          <p className="mx-auto mt-2 max-w-[400px] text-sm text-[#73726c] dark:text-[#a3a29b]">
            It may take a minute for BeeBlast to read your website. You can leave and come back.
          </p>
          <ul className="mx-auto mt-6 max-w-[320px] space-y-3 text-left text-sm">
            {DRAFT_STEPS.map((step, i) => (
              <li key={step} className="flex items-center gap-3">
                {i < stepIdx ? (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0a7a44] text-xs text-white">✓</span>
                ) : i === stepIdx ? (
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#d9d9d6] border-t-[#0a7a44]" aria-label="Working" />
                ) : (
                  <span className="h-5 w-5 rounded-full border border-[#d9d9d6]" />
                )}
                <span className={i <= stepIdx ? "text-black dark:text-white" : "text-[#a3a29b]"}>
                  {step === "Analyzing" ? `Analyzing ${domainOf(site) || "your website"}…` : `${step}…`}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  }

  // ---- Draft ready (Clay: "Your draft is ready") ----
  if (phase === "ready") {
    return (
      <div className="mx-auto max-w-[460px] pt-6">
        <div className="rounded-xl border border-[#e5e5e2] bg-white px-6 py-7 text-center dark:border-[#2c2c2a] dark:bg-[#1a1a19]">
          <h1 className="text-[22px] font-semibold tracking-tight">Your draft is ready</h1>
          <p className="mx-auto mt-2 max-w-[400px] text-sm text-[#73726c] dark:text-[#a3a29b]">
            Review the details to make sure everything looks right.
          </p>
          {draftNote && <p className="mx-auto mt-3 max-w-[400px] rounded-lg bg-[#fdf6e3] px-3 py-2 text-left text-sm text-[#7a5b00]">{draftNote}</p>}
          <ul className="mx-auto mt-6 max-w-[320px] space-y-3 text-left text-sm">
            {DRAFT_STEPS.map((step) => (
              <li key={step} className="flex items-center gap-3">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0a7a44] text-xs text-white">✓</span>
                <span>{step === "Analyzing" ? `Analyzed ${domainOf(site) || "your website"}` : step === "Defining ICP" ? "Defined ICP" : step === "Mapping buyers" ? "Mapped buyers" : "Found buying signals"}: Complete</span>
              </li>
            ))}
            <li className="flex items-center gap-3">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0a7a44] text-xs text-white">✓</span>
              <span>Company products and description: Complete</span>
            </li>
          </ul>
          <button
            type="button" onClick={() => setPhase("filled")}
            className={`mt-6 w-full rounded-lg px-4 py-2.5 text-sm font-medium text-white ${CLAY_BLUE}`}
          >
            Review draft
          </button>
        </div>
      </div>
    );
  }

  // ---- Filled state: the Knowledge Hub ----
  if (phase === "filled") {
    return (
      <div className="mx-auto max-w-[1080px] pt-6">
        {!bannerDismissed && (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-[#dbeafe] bg-[#eff6ff] px-5 py-4 dark:border-[#1e3a5f] dark:bg-[#12233a]">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">BeeBlast is built around your business</p>
              <p className="mt-0.5 text-sm text-[#73726c] dark:text-[#a3a29b]">Get smarter insights and recommendations based on your exact strategy, customers, and products.</p>
            </div>
            <button type="button" aria-label="Dismiss" onClick={() => setBannerDismissed(true)} className="rounded px-1 text-[#73726c] hover:text-black dark:hover:text-white">×</button>
          </div>
        )}
        <div className="grid gap-6 lg:grid-cols-[180px_minmax(0,1fr)_260px]">
          <nav aria-label="On this page" className="hidden lg:block">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#73726c]">On this page</p>
            <ul className="mt-3 space-y-2 text-sm">
              {sections.map((s) => (
                <li key={s.id}><a href={`#section-${s.id}`} className="text-[#73726c] hover:text-black dark:text-[#a3a29b] dark:hover:text-white">{s.title}</a></li>
              ))}
            </ul>
          </nav>
          <div>
            <div className="flex items-center justify-between gap-3">
              <h1 className="text-[22px] font-semibold tracking-tight">Knowledge Hub</h1>
              <button
                type="button" onClick={() => setAdding((v) => !v)} disabled={customCount >= 3 && !adding}
                title={customCount >= 3 ? "Up to 3 custom sections" : undefined}
                className="shrink-0 rounded-lg border border-[#d9d9d6] px-3 py-1.5 text-sm font-medium hover:border-[#0a7a44] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#3a3a38]"
              >
                + Add section
              </button>
            </div>
            <p className="mt-1 text-sm text-[#73726c] dark:text-[#a3a29b]">
              This is the business context saved for your workspace. It shapes every new draft, and sections you edit are never overwritten — keep it accurate.
            </p>
            {customCount >= 3 && <p className="mt-1 text-xs text-[#73726c]">Up to 3 custom sections — remove one to add another.</p>}
            {adding && (
              <div className="mt-4 rounded-xl border border-[#e5e5e2] bg-white p-4 dark:border-[#2c2c2a] dark:bg-[#1a1a19]">
                <label className="block">
                  <span className="text-sm font-medium">Section title</span>
                  <input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="e.g. Pricing notes" className={`${inputCls} mt-1.5 max-w-none`} />
                </label>
                <label className="mt-3 block">
                  <span className="text-sm font-medium">Section body</span>
                  <textarea value={newBody} onChange={(e) => setNewBody(e.target.value)} rows={4} placeholder="What should BeeBlast know about this?" className="mt-1.5 w-full rounded-lg border border-[#d9d9d6] bg-white px-3 py-2 text-sm outline-none placeholder:text-[#a3a29b] focus:border-[#0a7a44] focus:ring-2 focus:ring-[#0a7a44]/20 dark:border-[#3a3a38] dark:bg-[#1a1a19]" />
                </label>
                <div className="mt-3 flex justify-end gap-2">
                  <button type="button" onClick={() => { setAdding(false); setNewTitle(""); setNewBody(""); }} className="rounded-lg border border-[#d9d9d6] px-3 py-1.5 text-sm font-medium dark:border-[#3a3a38]">Cancel</button>
                  <button type="button" onClick={addCustomSection} className={`rounded-lg px-3 py-1.5 text-sm font-medium text-white ${CLAY_BLUE}`}>Add section</button>
                </div>
              </div>
            )}
            <div className="mt-5 space-y-4">
              {sections.map((s) => (
                <section key={s.id} id={`section-${s.id}`} className="rounded-xl border border-[#e5e5e2] bg-white px-5 py-4 dark:border-[#2c2c2a] dark:bg-[#1a1a19]">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-base font-semibold">{s.title}</h2>
                    <div className="relative flex shrink-0 items-center gap-1">
                      <button
                        type="button" aria-label={`Actions for ${s.title}`}
                        onClick={(e) => { e.stopPropagation(); setOpenMenu(openMenu === s.id ? null : s.id); }}
                        className="rounded px-2 py-1 text-[#73726c] hover:bg-[#f5f5f2] hover:text-black dark:hover:bg-[#2c2c2a] dark:hover:text-white"
                      >⋯</button>
                      <button
                        type="button" onClick={() => { setEditing(s); setEditBody(s.body); }}
                        className="rounded-lg border border-[#d9d9d6] px-3 py-1 text-sm font-medium hover:border-[#0a7a44] dark:border-[#3a3a38]"
                      >Edit</button>
                      {openMenu === s.id && (
                        <div className="absolute right-0 top-9 z-10 min-w-[160px] rounded-lg border border-[#e5e5e2] bg-white py-1 shadow-lg dark:border-[#2c2c2a] dark:bg-[#1a1a19]" onClick={(e) => e.stopPropagation()}>
                          <button type="button" className="block w-full px-3 py-2 text-left text-sm hover:bg-[#f5f5f2] dark:hover:bg-[#2c2c2a]" onClick={() => { setOpenMenu(null); setEditing(s); setEditBody(s.body); }}>Edit section</button>
                          {s.custom && <button type="button" className="block w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-[#f5f5f2] dark:hover:bg-[#2c2c2a]" onClick={() => { setOpenMenu(null); deleteSection(s.id); }}>Delete section</button>}
                        </div>
                      )}
                    </div>
                  </div>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed">{s.body}</p>
                  <p className="mt-3 border-t border-[#f0f0ed] pt-2 text-xs text-[#a3a29b] dark:border-[#2c2c2a]">
                    Edited by {s.source === "edited" ? "you" : "BeeBlast"} · Based on {s.source === "edited" ? "your edits" : "your website"} · {fmtDate(s.updatedAt)}
                  </p>
                </section>
              ))}
            </div>
            <details className="mt-6 rounded-xl border border-[#e5e5e2] bg-white px-5 py-4 dark:border-[#2c2c2a] dark:bg-[#1a1a19]">
              <summary className="cursor-pointer text-sm font-medium">Website &amp; files — change the source and draft again</summary>
              <div className="mt-4">
                {websiteField}
                <div className="mt-5 flex items-center gap-3 text-xs text-[#73726c] dark:text-[#a3a29b]" aria-hidden="true">
                  <span className="h-px flex-1 bg-[#e5e5e2] dark:bg-[#2c2c2a]" />
                  <span>or add context</span>
                  <span className="h-px flex-1 bg-[#e5e5e2] dark:bg-[#2c2c2a]" />
                </div>
                {dropZone}
                {aboutField}
                <button
                  type="button" onClick={saveWebsiteAndRedraft} disabled={busy}
                  className={`mt-5 w-full rounded-lg px-4 py-2.5 text-sm font-medium text-white ${CLAY_BLUE} disabled:cursor-not-allowed disabled:opacity-50`}
                >
                  {busy ? "Drafting…" : "Save & draft again"}
                </button>
                <p className="mt-2 text-xs text-[#73726c] dark:text-[#a3a29b]">Drafting again replaces the sections still marked as drafts. Sections you edited are kept.</p>
              </div>
            </details>
          </div>
          <aside>
            <p className="text-sm font-semibold">Keep building</p>
            <p className="mt-1 text-sm text-[#73726c] dark:text-[#a3a29b]">Add documents or describe your business to deepen BeeBlast&apos;s understanding.</p>
            <div className="mt-3 space-y-3">
              <div className="rounded-xl border border-[#e5e5e2] bg-white p-4 dark:border-[#2c2c2a] dark:bg-[#1a1a19]">
                <p className="text-sm font-medium">Refine your context</p>
                <p className="mt-0.5 text-xs text-[#73726c] dark:text-[#a3a29b]">Answer a few questions about what you sell and who buys it.</p>
                <button
                  type="button"
                  onClick={() => { const d = document.querySelector("details"); if (d) d.open = true; aboutRef.current?.focus(); aboutRef.current?.scrollIntoView({ block: "center" }); }}
                  className="mt-2 text-sm font-medium text-[#0a7a44] underline"
                >Answer questions</button>
              </div>
              <div className="rounded-xl border border-[#e5e5e2] bg-white p-4 dark:border-[#2c2c2a] dark:bg-[#1a1a19]">
                <p className="text-sm font-medium">Upload anything</p>
                <p className="mt-0.5 text-xs text-[#73726c] dark:text-[#a3a29b]">Call notes, briefs and other text files (.txt, .md, .csv) are read into your context.</p>
                <button type="button" onClick={() => fileRef.current?.click()} className="mt-2 text-sm font-medium text-[#0a7a44] underline">Upload files</button>
              </div>
            </div>
            <p className="mt-4 text-sm font-semibold">Context</p>
            <p className="mt-1 text-xs text-[#73726c] dark:text-[#a3a29b]">{site ? `Website: ${domainOf(site)}` : "No website added yet."} {attached.length > 0 ? `· ${attached.length} file${attached.length > 1 ? "s" : ""} attached` : ""}</p>
          </aside>
        </div>
        {editing && (
          <EditModal section={editing} body={editBody} setBody={setEditBody} onCancel={() => setEditing(null)} onSave={saveEdit} />
        )}
      </div>
    );
  }

  // ---- Empty state (AUD-208 card; Continue now drafts) ----
  return (
    <div className="mx-auto max-w-[460px] pt-6">
      <div className="rounded-xl border border-[#e5e5e2] bg-white px-6 py-7 text-center dark:border-[#2c2c2a] dark:bg-[#1a1a19]">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eef4ea] text-[#0a7a44] dark:bg-[#1d2b1d]">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l1.8 4.7L18.5 9l-4.7 1.8L12 15.5l-1.8-4.7L5.5 9l4.7-1.3L12 3z" /><path d="M19 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8.8-2.2z" /></svg>
        </div>
        <h1 className="mt-4 text-[22px] font-semibold tracking-tight">BeeBlast works better when it knows your business</h1>
        <p className="mx-auto mt-2 max-w-[400px] text-sm text-[#73726c] dark:text-[#a3a29b]">
          Add a website, upload files, or connect an app to draft details about your strategy, customers, and products.
        </p>
        <div className="mt-6 text-left">
          {websiteField}
          <div className="mt-5 flex items-center gap-3 text-xs text-[#73726c] dark:text-[#a3a29b]" aria-hidden="true">
            <span className="h-px flex-1 bg-[#e5e5e2] dark:bg-[#2c2c2a]" />
            <span>or add context</span>
            <span className="h-px flex-1 bg-[#e5e5e2] dark:bg-[#2c2c2a]" />
          </div>
          {dropZone}
          {aboutField}
          <button
            type="button" onClick={runDraft} disabled={busy}
            className={`mt-5 w-full rounded-lg px-4 py-2.5 text-sm font-medium text-white ${CLAY_BLUE} disabled:cursor-not-allowed disabled:opacity-50`}
          >
            {busy ? "Drafting…" : "Continue →"}
          </button>
          <p className="mt-2 text-center text-xs text-[#73726c] dark:text-[#a3a29b]">Continue drafts your Knowledge Hub from your website — review and edit each section before it is used.</p>
        </div>
      </div>
      {editing && (
        <EditModal section={editing} body={editBody} setBody={setEditBody} onCancel={() => setEditing(null)} onSave={saveEdit} />
      )}
    </div>
  );
}
