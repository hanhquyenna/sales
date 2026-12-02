"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CLAY_BLUE, inputCls } from "./controls";
import { useToasts } from "../Toasts";
import { parseSections, sectionAttribution, MAX_SUBSECTIONS, type AiSection, type AiSubsection } from "@/lib/ai-context-draft";
import {
  STANDARD_FIELDS,
  STANDARD_FIELDS_BY_KEY,
  isStandardFieldEmpty,
  type StandardFieldState,
} from "@/lib/standard-input-defs";
import { FieldEditor, stateFor, parseStandardInputs, fmtDate } from "./StandardFieldEditors";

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
// edits" after a manual save.
// AUD-277 (Clay parity): sections carry SUBSECTIONS (Buyer Personas
// drafts one per persona, with Target titles / Why they buy), every
// section and subsection shows its own attribution (who + when +
// based on), a "Refine your context" CHAT proposes edits the user
// applies or discards (nothing is written without their tap), and
// uploaded documents are actually READ wherever the stack can: text
// files client-side, PDFs via the platform AI and PPTX/DOCX via their
// XML text runs server-side. A file that can't be read is listed by
// name and the UI says so for that file. The claymation backdrop is
// not built (AUD-209, owner asset decision) and the "or import from"
// row is not built (needs OAuth provider connections).
type AttachedFile = { name: string; size: number; type: string; content?: string; unreadable?: boolean };

// Knowledge Hub source state (lib/ai-context-sources.ts): which
// sources the saved sections were drafted from, which late-source
// offers were dismissed, and what the server detected as available.
type SourcesState = {
  used: { website?: string; hubspot?: boolean; companyJobId?: string; companyDomain?: string };
  dismissed: { hubspot?: string; company?: string };
};
type SourceStatus = {
  hubspotConnected: boolean;
  hubspotAvailable: boolean;
  companyAvailable: { jobId: string; domain: string } | null;
  companyPending: boolean;
};
type OfferSource = "hubspot" | "company";

function parseSourcesState(raw: string): SourcesState {
  try {
    const v = JSON.parse(raw);
    return { used: v?.used ?? {}, dismissed: v?.dismissed ?? {} };
  } catch { return { used: {}, dismissed: {} }; }
}

function parseSourceStatus(raw: string): SourceStatus {
  try {
    const v = JSON.parse(raw);
    return {
      hubspotConnected: v?.hubspotConnected === true,
      hubspotAvailable: v?.hubspotAvailable === true,
      companyAvailable: v?.companyAvailable ?? null,
      companyPending: v?.companyPending === true,
    };
  } catch { return { hubspotConnected: false, hubspotAvailable: false, companyAvailable: null, companyPending: false }; }
}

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

// "8 hours ago"-style relative time for attribution footers (Clay
// shows recency, not a bare date). Falls back to the date past a week.
function relativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const mins = Math.max(0, Math.round((Date.now() - then) / 60_000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} minute${mins === 1 ? "" : "s"} ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  if (days <= 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  return fmtDate(iso);
}

function fmtSize(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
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

// AUD-277: add / edit / rename a subsection — one modal, module
// level for the same remount reason as EditModal above.
function SubsectionModal({ mode, sectionTitle, subTitle, title, setTitle, body, setBody, onCancel, onSave }: {
  mode: "add" | "edit" | "rename";
  sectionTitle: string;
  subTitle: string;
  title: string;
  setTitle: (v: string) => void;
  body: string;
  setBody: (v: string) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  const heading = mode === "add" ? `Add subsection to ${sectionTitle}` : mode === "rename" ? `Rename subsection` : `Edit ${subTitle} · Manual edit · Attributed to you`;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onCancel}>
      <div className="w-full max-w-[520px] rounded-xl bg-white p-6 shadow-xl dark:bg-[#1a1a19]" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-base font-semibold">{heading}</h2>
        {mode !== "edit" && (
          <label className="mt-4 block">
            <span className="text-sm font-medium">Subsection title</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Sales Directors and Leaders" className="mt-1.5 w-full rounded-lg border border-[#d9d9d6] bg-white px-3 py-2 text-sm outline-none placeholder:text-[#a3a29b] focus:border-[#0a7a44] focus:ring-2 focus:ring-[#0a7a44]/20 dark:border-[#3a3a38] dark:bg-[#1a1a19]" />
          </label>
        )}
        {mode !== "rename" && (
          <label className="mt-4 block">
            <span className="text-sm font-medium">Subsection body</span>
            <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={8} placeholder={"Target titles:\n• …\n\nWhy they buy:\n• …"} className="mt-1.5 w-full rounded-lg border border-[#d9d9d6] bg-white px-3 py-2 text-sm outline-none placeholder:text-[#a3a29b] focus:border-[#0a7a44] focus:ring-2 focus:ring-[#0a7a44]/20 dark:border-[#3a3a38] dark:bg-[#1a1a19]" />
          </label>
        )}
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="rounded-lg border border-[#d9d9d6] px-4 py-2 text-sm font-medium dark:border-[#3a3a38]">Cancel</button>
          <button type="button" onClick={onSave} className={`rounded-lg px-4 py-2 text-sm font-medium text-white ${CLAY_BLUE}`}>{mode === "add" ? "Add subsection" : "Save changes"}</button>
        </div>
      </div>
    </div>
  );
}

// Offer fields (O1–O6) under the Company Description section (brief
// §1.2): the same fields-first pattern as the ICP — the prose stays
// the reading view, the fields are what booking partners consume.
function OfferFields({ inputs, onSave }: { inputs: Record<string, StandardFieldState>; onSave: (key: string, value: unknown) => void }) {
  const defs = STANDARD_FIELDS.filter((d) => d.group === "offer");
  return (
    <div className="mt-4 border-t border-[#f0f0ed] pt-3 dark:border-[#2c2c2a]">
      <p className="text-sm font-semibold">Your offer — the details booking partners ask for</p>
      <p className="mt-0.5 text-xs text-[#73726c] dark:text-[#a3a29b]">Every booking partner asks for these, so they live here with your company description instead of being re-typed at every booking.</p>
      <div className="mt-3 space-y-4">
        {defs.map((def) => (
          <FieldEditor key={def.key} def={def} state={stateFor(inputs, def)} onSave={onSave} />
        ))}
      </div>
    </div>
  );
}

// Targeting fields (T1–T11) under the Ideal Customer Profile section
// (brief §1.1): the minimal AUD-265-style field editor — AUD-265
// Slice B has not landed, so this slice ships the editor itself and
// does NOT re-render the paragraph from the fields (that stays Slice
// B's job). Suppression + hard rules sit together as one "Never
// contact" editor, list first, rules line second.
function TargetingFields({ inputs, onSave }: { inputs: Record<string, StandardFieldState>; onSave: (key: string, value: unknown) => void }) {
  const defs = STANDARD_FIELDS.filter((d) => d.group === "targeting");
  const byKey = (k: string) => STANDARD_FIELDS_BY_KEY[k];
  // LAND-50 (AUD-265 Slice B remainder): "Find with this ICP" — the
  // bridge into Find. Offered only when the ICP actually holds
  // targeting values; an all-empty ICP gets the hint instead of two
  // buttons that would open an unfiltered search wearing ICP clothes.
  const hasTargeting = defs.some((d) => !isStandardFieldEmpty(d, stateFor(inputs, d).value));
  return (
    <div className="mt-4 border-t border-[#f0f0ed] pt-3 dark:border-[#2c2c2a]">
      <p className="text-sm font-semibold">Targeting — the fields behind this section</p>
      <p className="mt-0.5 text-xs text-[#73726c] dark:text-[#a3a29b]">The same values your searches and bookings use — change one here and every search and booking sees it.</p>
      <div className="mt-3 space-y-4">
        {defs.filter((d) => !["suppression", "disqualifiers"].includes(d.key)).map((def) => (
          <FieldEditor key={def.key} def={def} state={stateFor(inputs, def)} onSave={onSave} />
        ))}
        <div className="rounded-lg border border-[#e5e5e2] px-3 py-3 dark:border-[#2c2c2a]">
          <p className="text-sm font-semibold">Never contact</p>
          <p className="mt-0.5 text-xs text-[#73726c] dark:text-[#a3a29b]">Existing customers, open deals and competitors are never contacted. The list holds names; the rules line holds the kinds of business that never count.</p>
          <div className="mt-3 space-y-4">
            <FieldEditor def={byKey("suppression")} state={stateFor(inputs, byKey("suppression"))} onSave={onSave} />
            <FieldEditor def={byKey("disqualifiers")} state={stateFor(inputs, byKey("disqualifiers"))} onSave={onSave} />
          </div>
        </div>
      </div>
      {hasTargeting ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/app/find/companies?fromIcp=1" className="flex h-8 items-center rounded-md border border-[#e5e5e2] bg-white px-3 text-sm font-medium hover:bg-[#f9f8f6] dark:border-[#2c2c2a] dark:bg-transparent">
            Find companies with this ICP
          </Link>
          <Link href="/app/find/people?fromIcp=1" className="flex h-8 items-center rounded-md border border-[#e5e5e2] bg-white px-3 text-sm font-medium hover:bg-[#f9f8f6] dark:border-[#2c2c2a] dark:bg-transparent">
            Find people with this ICP
          </Link>
        </div>
      ) : (
        <p className="mt-4 text-xs text-[#73726c] dark:text-[#a3a29b]">Fill in any targeting field and you can start a Find from this ICP — the search opens with these values already in it.</p>
      )}
    </div>
  );
}

// AUD-277: a refine-chat proposal as the client tracks it (the chat
// route returns the same shape minus `status`).
type ChatProposalCard = {
  id: string;
  action: "replace_section" | "add_subsection" | "replace_subsection";
  sectionId: string;
  sectionTitle: string;
  subsectionId?: string;
  subsectionTitle?: string;
  title?: string;
  body: string;
  status: "pending" | "applied" | "discarded";
  attachmentName?: string;
};
type ChatMsg = { role: "user" | "assistant"; text: string; error?: boolean };

function domainOf(site: string): string {
  try { return new URL(/^https?:\/\//i.test(site) ? site : `https://${site}`).hostname.replace(/^www\./, ""); } catch { return site.replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0]; }
}

export default function AiContextForm({ website, context, files, sections: sectionsRaw, sourcesState, sourceStatus, standardInputs, firstRun }: { website: string; context: string; files: string; sections: string; sourcesState: string; sourceStatus: string; standardInputs: string; firstRun: boolean }) {
  const { push } = useToasts();
  const [site, setSite] = useState(website);
  const [text, setText] = useState(context);
  const [attached, setAttached] = useState<AttachedFile[]>(() => parseFiles(files));
  const [sections, setSections] = useState<AiSection[]>(() => parseSections(sectionsRaw));
  const initialStatus = parseSourceStatus(sourceStatus);
  const [srcState, setSrcState] = useState<SourcesState>(() => parseSourcesState(sourcesState));
  const [hubspotConnected] = useState(initialStatus.hubspotConnected);
  const [hubspotAvailable, setHubspotAvailable] = useState(initialStatus.hubspotAvailable);
  const [companyAvailable, setCompanyAvailable] = useState(initialStatus.companyAvailable);
  const [companyPending, setCompanyPending] = useState(initialStatus.companyPending);
  // null = untouched: the offer defaults to every section the user
  // has not edited. An explicit array (even empty) is their choice.
  const [offerSel, setOfferSel] = useState<Record<OfferSource, string[] | null>>({ hubspot: null, company: null });
  const [offerBusy, setOfferBusy] = useState<OfferSource | null>(null);
  // AUD-267: two-step confirm for section delete/clear (first click
  // arms the menu item, second click acts) and for Start over.
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [clearing, setClearing] = useState<string | null>(null);
  const [confirmStartOver, setConfirmStartOver] = useState(false);
  const [phase, setPhase] = useState<"empty" | "learning" | "ready" | "filled">(parseSections(sectionsRaw).length > 0 ? "filled" : "empty");
  const [stepIdx, setStepIdx] = useState(0);
  const [draftNote, setDraftNote] = useState("");
  // BF-05a: whether the draft actually read the website (from the
  // draft response) — the ready checklist may only claim steps that
  // ran, so it renders from this + the drafted sections, never from
  // a fixed list.
  const [draftReachable, setDraftReachable] = useState<boolean | null>(null);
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
  // AUD-277: subsection UI state (chip filter per section, the
  // add/edit/rename modal) and the refine chat (drawer, messages,
  // proposals awaiting the user's tap, one attachment).
  const [subFilter, setSubFilter] = useState<Record<string, string>>({});
  const [subModal, setSubModal] = useState<{ mode: "add" | "edit" | "rename"; sectionId: string; subId?: string; title: string; body: string } | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatConfigured, setChatConfigured] = useState<boolean | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMsg[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatBusy, setChatBusy] = useState(false);
  const [proposals, setProposals] = useState<ChatProposalCard[]>([]);
  const [chatAttachment, setChatAttachment] = useState<{ name: string; content: string } | null>(null);
  const [chatAttachFailed, setChatAttachFailed] = useState<string | null>(null);
  const [chatAttachBusy, setChatAttachBusy] = useState(false);
  const chatFileRef = useRef<HTMLInputElement>(null);
  const chatScrollRef = useRef<HTMLDivElement>(null);
  // Hub-input Slice 2: the standardized fields, read once from the
  // server prop and refreshed from every save response. Saving is
  // free, always — a field save never touches the credit balance.
  const [inputs, setInputs] = useState<Record<string, StandardFieldState>>(() => parseStandardInputs(standardInputs));
  const [fieldSave, setFieldSave] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [fieldError, setFieldError] = useState<string | null>(null);

  async function saveStandardFields(patch: Record<string, unknown>) {
    setFieldSave("saving");
    setFieldError(null);
    try {
      const res = await fetch("/api/settings/ai-context", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fields: patch }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || "Save failed");
      if (j.fields) setInputs(j.fields as Record<string, StandardFieldState>);
      setFieldSave("saved");
    } catch (e) {
      setFieldSave("error");
      setFieldError(e instanceof Error ? e.message : "Save failed");
    }
  }

  // Hub-first first run (brief §2 H1): Skip is a real choice, not a
  // trap — recording it means the first-run screen never re-imposes
  // itself, and Home states the consequence in one line instead.
  async function skipFirstRun() {
    try {
      await fetch("/api/settings/ai-context", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ intro: "skip" }),
      });
    } catch { /* the record is a courtesy — the exit must not depend on it */ }
    window.location.href = "/app";
  }

  const customCount = sections.filter((s) => s.custom).length;
  // Hub-first "done enough", stated on the Hub itself (brief §2 H1
  // step 6): what is now true, in one line — never a claim the Hub
  // cannot back up.
  const targetingDone = ["industries", "locations", "companySize", "jobTitles", "seniorityLevels"].every(
    (k) => !isStandardFieldEmpty(STANDARD_FIELDS_BY_KEY[k], inputs[k]?.value),
  );
  const dirty =
    site.trim() !== website ||
    text.trim() !== context ||
    JSON.stringify(attached) !== JSON.stringify(parseFiles(files));

  // AUD-268: close the section ⋯ menu on an outside click. The menu's
  // React stopPropagation does NOT stop this native document listener
  // (verified by click-path instrumentation: the bubble-phase document
  // listener fires on menu-item clicks), so ignore clicks inside any
  // section-menu wrapper (toggle button + menu) instead of relying on
  // propagation. Arming state resets when the menu closes.
  useEffect(() => {
    if (!openMenu) return;
    const close = (e: MouseEvent) => {
      if ((e.target as HTMLElement | null)?.closest?.("[data-hub-section-menu]")) return;
      setOpenMenu(null);
      setConfirmDelete(null);
    };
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

  // AUD-277: probe the refine chat's availability when the drawer
  // first opens, so the not-set-up state shows before the user types.
  useEffect(() => {
    if (!chatOpen || chatConfigured !== null) return;
    fetch("/api/settings/ai-context/chat")
      .then((r) => r.json())
      .then((j) => setChatConfigured(j.configured !== false))
      .catch(() => { /* leave unknown; the first send will find out */ });
  }, [chatOpen, chatConfigured]);

  useEffect(() => {
    if (chatOpen && chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chatOpen, chatMessages, proposals, chatBusy]);

  // AUD-277: read a file into context wherever the stack can. Text
  // files are read here; PDFs and Office decks/docs go to the
  // server extract route (platform AI for PDFs, XML text runs for
  // PPTX/DOCX). A file that can't be read comes back flagged
  // `unreadable` — it is listed by name and the UI says so.
  async function readFileForContext(f: File): Promise<AttachedFile> {
    const row: AttachedFile = { name: f.name, size: f.size, type: f.type };
    const lower = f.name.toLowerCase();
    if (TEXT_TYPES.some((ext) => lower.endsWith(ext))) {
      try { row.content = (await f.text()).slice(0, 20_000); } catch { row.unreadable = true; }
      return row;
    }
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result));
        r.onerror = () => reject(new Error("read failed"));
        r.readAsDataURL(f);
      });
      const res = await fetch("/api/settings/ai-context/extract", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: f.name, dataBase64: dataUrl.split(",")[1] ?? "" }),
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok && j.readable && typeof j.content === "string" && j.content.length > 0) row.content = j.content;
      else row.unreadable = true;
    } catch { row.unreadable = true; }
    return row;
  }

  async function addFiles(list: FileList | File[]) {
    const next = [...attached];
    for (const f of Array.from(list)) {
      if (next.length >= MAX_FILES) { push("Too many files", `Up to ${MAX_FILES} context files.`); break; }
      if (f.size > MAX_BYTES) { push("File too large", `${f.name} is over 10 MB.`); continue; }
      if (next.some((a) => a.name === f.name && a.size === f.size)) continue;
      next.push(await readFileForContext(f));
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
    // AUD-269: persist the sources FIRST, before the nothing-to-draft
    // check — clearing the last source by hand (website/About emptied)
    // and pressing "Save & draft again" must save the clear. The old
    // order returned early on empty sources and left the cleared text
    // stored, so the About text came back verbatim after a reload.
    setBusy(true);
    try {
      const saveRes = await fetch("/api/settings/workspace", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aiWebsite: site, aiContext: text, aiFiles: attached }),
      });
      if (!saveRes.ok) throw new Error("Save failed");
    } catch {
      setBusy(false);
      push("Save failed", "Try again.");
      return;
    }
    if (!site.trim() && !text.trim() && attached.filter((a) => a.content).length === 0) {
      setBusy(false);
      push("Nothing to draft from", "Add a website or describe your business first.");
      return;
    }
    setDraftNote("");
    setPhase("learning");
    try {
      const res = await fetch("/api/settings/ai-context/draft", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ website: site, about: text, fileTexts: attached.map((a) => a.content).filter(Boolean) }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || "Draft failed");
      const next = parseSections(JSON.stringify(j.sections || []));
      setSections(next);
      setDraftReachable(typeof j.reachable === "boolean" ? j.reachable : null);
      if (j.aiSources) {
        setSrcState(j.aiSources as SourcesState);
        if ((j.aiSources as SourcesState).used.hubspot) setHubspotAvailable(false);
        if ((j.aiSources as SourcesState).used.companyJobId) setCompanyAvailable(null);
      }
      setCompanyPending(!!j.companyPending);
      if (j.reachable === false && site.trim()) setDraftNote(`We couldn't reach ${domainOf(site)}, so this draft is based on what you told us — review it carefully.`);
      setPhase("ready");
      // The draft writes the targeting fields server-side (T1–T5 from
      // the sources) — refresh the editors so they show the new values.
      fetch("/api/settings/ai-context")
        .then((r) => r.json())
        .then((fj) => { if (fj.fields) setInputs(fj.fields as Record<string, StandardFieldState>); })
        .catch(() => { /* editors keep their pre-draft values until reload */ });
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

  // ---- Late-source offers ----
  // A source that arrives after the draft (HubSpot connected later,
  // company data that landed later) is offered, never merged silently.
  // The user picks the sections it may re-draft; edited sections are
  // excluded by the server as well as disabled here.
  function offerSelection(source: OfferSource): string[] {
    const stored = offerSel[source];
    if (stored !== null) return stored;
    return sections.filter((s) => !s.custom && s.source !== "edited").map((s) => s.id);
  }

  async function applySource(source: OfferSource) {
    const sectionIds = offerSelection(source).filter((id) => {
      const s = sections.find((x) => x.id === id);
      return s && s.source !== "edited";
    });
    if (sectionIds.length === 0) { push("Pick a section", "Choose at least one section this source may re-draft."); return; }
    setOfferBusy(source);
    try {
      const res = await fetch("/api/settings/ai-context/apply-source", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source, sectionIds }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || "Could not apply the source");
      setSections(parseSections(JSON.stringify(j.sections || [])));
      if (j.aiSources) setSrcState(j.aiSources as SourcesState);
      if (source === "hubspot") setHubspotAvailable(false);
      if (source === "company") { setCompanyAvailable(null); setCompanyPending(false); }
      const applied = Array.isArray(j.applied) ? j.applied.join(", ") : "";
      const skipped = Array.isArray(j.skippedEdited) && j.skippedEdited.length ? ` ${j.skippedEdited.join(", ")} stayed as it is — you've edited it.` : "";
      push("Source folded in", `${applied ? `Re-drafted: ${applied}.` : ""}${skipped}`);
    } catch (e) {
      push("Could not fold in the source", e instanceof Error ? e.message : "Try again.");
    } finally {
      setOfferBusy(null);
    }
  }

  async function dismissOffer(source: OfferSource) {
    setOfferBusy(source);
    try {
      const res = await fetch("/api/settings/ai-context/source-offer", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source, action: "dismiss" }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || "Dismiss failed");
      if (j.aiSources) setSrcState(j.aiSources as SourcesState);
    } catch { push("Dismiss failed", "Try again."); } finally { setOfferBusy(null); }
  }

  async function reopenOffer(source: OfferSource) {
    try {
      const res = await fetch("/api/settings/ai-context/source-offer", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source, action: "reopen" }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || "Reopen failed");
      if (j.aiSources) setSrcState(j.aiSources as SourcesState);
    } catch { push("Could not reopen the offer", "Try again."); }
  }

  // ---- Late-source offer card (first amendment) ----
  // A source that arrived after the draft is offered, never merged
  // silently. Edited sections are disabled with the reason shown;
  // cleared ("empty") sections can be re-drafted like any draft.
  const offerCard = (source: OfferSource, title: string, blurb: string) => {
    const sel = offerSelection(source);
    return (
      <div className="mt-5 rounded-xl border border-[#bcd8c3] bg-[#f2f8f1] px-5 py-4 dark:border-[#2c4a34] dark:bg-[#16241a]">
        <p className="text-sm font-semibold">{title}</p>
        <p className="mt-0.5 text-sm text-[#73726c] dark:text-[#a3a29b]">{blurb}</p>
        <div className="mt-3 space-y-2">
          {sections.filter((s) => !s.custom).map((s) => {
            const edited = s.source === "edited";
            const checked = !edited && sel.includes(s.id);
            return (
              <label key={s.id} className={`flex items-start gap-2 text-sm ${edited ? "text-[#a3a29b]" : ""}`}>
                <input
                  type="checkbox" disabled={edited} checked={checked}
                  onChange={(e) => setOfferSel((prev) => ({ ...prev, [source]: e.target.checked ? [...sel, s.id] : sel.filter((id) => id !== s.id) }))}
                  className="mt-0.5"
                />
                <span>{s.title}{edited && <span className="block text-xs">You&apos;ve edited this section — it stays exactly as it is.</span>}</span>
              </label>
            );
          })}
        </div>
        <div className="mt-4 flex gap-2">
          <button
            type="button" onClick={() => applySource(source)} disabled={offerBusy === source || sel.length === 0}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium text-white ${CLAY_BLUE} disabled:cursor-not-allowed disabled:opacity-50`}
          >
            {offerBusy === source ? "Applying…" : "Apply to selected sections"}
          </button>
          <button
            type="button" onClick={() => dismissOffer(source)} disabled={offerBusy === source}
            className="rounded-lg border border-[#d9d9d6] px-3 py-1.5 text-sm font-medium dark:border-[#3a3a38]"
          >
            No thanks
          </button>
        </div>
      </div>
    );
  };

  async function saveEdit() {
    if (!editing) return;
    // AUD-266 SP-03 — a blank save is a clear, not an edit: source
    // "empty" keeps the attribution honest ("Empty — not filled yet")
    // and lets the next draft fill the section again. "edited" on an
    // empty body claimed "Edited by you" over nothing.
    const cleared = editBody.trim() === "";
    const next = sections.map((s) => s.id === editing.id ? (cleared
      ? { ...s, body: editBody, source: "empty" as const, updatedAt: new Date().toISOString() }
      : { ...s, body: editBody, source: "edited" as const, editedBy: "you" as const, basedOn: "Based on your edits", updatedAt: new Date().toISOString() }) : s);
    try {
      await saveSections(next);
      setEditing(null);
      push("Saved", `"${editing.title}" updated.`);
    } catch { push("Save failed", "Try again."); }
  }

  // ---- AUD-277: subsections ----
  function openSubModal(mode: "add" | "edit" | "rename", section: AiSection, sub?: AiSubsection) {
    setSubModal({
      mode,
      sectionId: section.id,
      subId: sub?.id,
      title: sub?.title ?? "",
      body: sub?.body ?? "",
    });
  }

  async function saveSubModal() {
    if (!subModal) return;
    const section = sections.find((s) => s.id === subModal.sectionId);
    if (!section) { setSubModal(null); return; }
    const now = new Date().toISOString();
    if (subModal.mode === "add") {
      if (!subModal.title.trim() || !subModal.body.trim()) { push("Title and body needed", "Give the subsection a title and some text."); return; }
      if ((section.subsections?.length ?? 0) >= MAX_SUBSECTIONS) { push("Subsection limit", `Up to ${MAX_SUBSECTIONS} subsections per section.`); return; }
      const sub: AiSubsection = {
        id: `sub-${Date.now()}`,
        title: subModal.title.trim().slice(0, 100),
        body: subModal.body.trim().slice(0, 5000),
        editedBy: "you",
        basedOn: "Based on your edits",
        updatedAt: now,
      };
      const next = sections.map((s) => s.id === section.id ? { ...s, subsections: [...(s.subsections ?? []), sub] } : s);
      try { await saveSections(next); setSubModal(null); push("Subsection added", `"${sub.title}" added to ${section.title}.`); }
      catch { push("Save failed", "Try again."); }
      return;
    }
    const sub = (section.subsections ?? []).find((x) => x.id === subModal.subId);
    if (!sub) { setSubModal(null); return; }
    if (subModal.mode === "rename" && !subModal.title.trim()) { push("Title needed", "Give the subsection a title."); return; }
    if (subModal.mode === "edit" && !subModal.body.trim()) { push("Body needed", "The subsection needs some text."); return; }
    const next = sections.map((s) => s.id === section.id ? {
      ...s,
      subsections: (s.subsections ?? []).map((x) => x.id === sub.id
        ? subModal.mode === "rename"
          ? { ...x, title: subModal.title.trim().slice(0, 100), editedBy: "you" as const, basedOn: "Based on your edits", updatedAt: now }
          : { ...x, body: subModal.body.trim().slice(0, 5000), editedBy: "you" as const, basedOn: "Based on your edits", updatedAt: now }
        : x),
    } : s);
    try { await saveSections(next); setSubModal(null); push("Saved", `"${sub.title}" updated.`); }
    catch { push("Save failed", "Try again."); }
  }

  async function deleteSubsection(section: AiSection, sub: AiSubsection) {
    const next = sections.map((s) => s.id === section.id ? { ...s, subsections: (s.subsections ?? []).filter((x) => x.id !== sub.id) } : s);
    try { await saveSections(next); push("Subsection removed", `"${sub.title}" removed from ${section.title}.`); }
    catch { push("Save failed", "Try again."); }
  }

  // ---- AUD-277: refine chat ----
  // The chat proposes; only the user's tap on a proposal writes.
  async function sendChat() {
    const text = chatInput.trim();
    if (!text || chatBusy) return;
    const nextMsgs: ChatMsg[] = [...chatMessages, { role: "user", text }];
    setChatMessages(nextMsgs);
    setChatInput("");
    setChatBusy(true);
    // Every failure lands IN the chat as a plain error message. (Live
    // defect, rev 00017: a failed call only fired a 5-second toast
    // outside the drawer and the chat kept no trace — the "thinking…"
    // line simply vanished.) The fetch also carries its own timeout
    // so a hung request resolves into that error state instead of
    // spinning forever; the route answers well inside it in every
    // server-side failure mode.
    const failInChat = (msg: string) =>
      setChatMessages([...nextMsgs, { role: "assistant", text: msg, error: true }]);
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 150_000);
    try {
      const res = await fetch("/api/settings/ai-context/chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMsgs, attachment: chatAttachment ?? undefined }),
        signal: ctl.signal,
      });
      const j = await res.json().catch(() => ({}));
      if (j.configured === false) { setChatConfigured(false); return; }
      if (!res.ok) {
        failInChat(typeof j.error === "string" && j.error ? j.error : "The refine assistant couldn't answer just now — nothing was changed. Try again.");
        return;
      }
      setChatConfigured(true);
      const hasReply = typeof j.reply === "string" && !!j.reply;
      const hasProposals = Array.isArray(j.proposals) && j.proposals.length > 0;
      if (!hasReply && !hasProposals) {
        failInChat("The refine assistant couldn't answer just now — nothing was changed. Try again.");
        return;
      }
      if (hasReply) {
        setChatMessages([...nextMsgs, { role: "assistant", text: j.reply }]);
      }
      if (hasProposals) {
        const attachName = chatAttachment?.name;
        setProposals((prev) => [...prev, ...j.proposals.map((p: Omit<ChatProposalCard, "status" | "attachmentName">) => ({ ...p, status: "pending" as const, attachmentName: attachName }))]);
      }
      setChatAttachment(null);
      setChatAttachFailed(null);
    } catch (e) {
      failInChat(e instanceof Error && e.name === "AbortError"
        ? "The refine assistant took too long to answer — nothing was changed. Try again."
        : "The refine assistant couldn't answer just now — nothing was changed. Try again.");
    } finally {
      clearTimeout(timer);
      setChatBusy(false);
    }
  }

  async function applyProposal(p: ChatProposalCard) {
    const basedOn = p.attachmentName ? `Based on ${p.attachmentName}` : "From chat";
    const now = new Date().toISOString();
    const next = sections.map((s) => {
      if (s.id !== p.sectionId) return s;
      if (p.action === "replace_section") {
        return { ...s, body: p.body, source: "edited" as const, editedBy: "ai" as const, basedOn, updatedAt: now };
      }
      if (p.action === "add_subsection") {
        const sub: AiSubsection = { id: `sub-${Date.now()}`, title: (p.title ?? "New subsection").slice(0, 100), body: p.body, editedBy: "ai", basedOn, updatedAt: now, keep: true };
        return { ...s, subsections: [...(s.subsections ?? []), sub].slice(0, MAX_SUBSECTIONS) };
      }
      return {
        ...s,
        subsections: (s.subsections ?? []).map((sub) => sub.id === p.subsectionId
          ? { ...sub, body: p.body, editedBy: "ai" as const, basedOn, updatedAt: now, keep: true }
          : sub),
      };
    });
    try {
      await saveSections(next);
      setProposals((prev) => prev.map((x) => x.id === p.id ? { ...x, status: "applied" as const } : x));
      push("Applied", `Your Knowledge Hub was updated — ${p.sectionTitle}.`);
    } catch { push("Save failed", "Try again."); }
  }

  function discardProposal(p: ChatProposalCard) {
    setProposals((prev) => prev.map((x) => x.id === p.id ? { ...x, status: "discarded" as const } : x));
  }

  async function addChatFile(f: File) {
    if (f.size > MAX_BYTES) { push("File too large", `${f.name} is over 10 MB.`); return; }
    setChatAttachBusy(true);
    try {
      const row = await readFileForContext(f);
      if (row.content) {
        setChatAttachment({ name: f.name, content: row.content });
        setChatAttachFailed(null);
      } else {
        setChatAttachment(null);
        setChatAttachFailed(f.name);
      }
    } finally {
      setChatAttachBusy(false);
    }
  }

  async function deleteSection(id: string) {
    const next = sections.filter((s) => s.id !== id);
    try { await saveSections(next); push("Section removed", ""); } catch { push("Save failed", "Try again."); }
  }

  // AUD-267 — clear a built-in section back to empty: the section
  // stays in the five, body "" and source "empty", so the next draft
  // fills it again from the sources. Deleting/clearing is an explicit
  // user action — the only way an edited section disappears.
  async function clearSection(id: string) {
    const next = sections.map((s) => s.id === id ? { ...s, body: "", source: "empty" as const, editedBy: "ai" as const, basedOn: "Based on your website", subsections: undefined, updatedAt: new Date().toISOString() } : s);
    try { await saveSections(next); push("Section cleared", "Draft again to fill it from your sources."); } catch { push("Save failed", "Try again."); }
  }

  // AUD-267 — remove a source server-side (see clear-source route).
  // Per-source targets leave the sections as drafted; "all" starts
  // the Hub over: sources + sections + source state cleared, and the
  // form returns to its first-time empty state.
  async function clearSource(target: "website" | "about" | "file" | "all", fileName?: string) {
    setClearing(target);
    try {
      const res = await fetch("/api/settings/ai-context/clear-source", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target, fileName }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || "Could not clear the source");
      if (j.aiSources) setSrcState(j.aiSources as SourcesState);
      if (target === "website" || target === "all") setSite("");
      if (target === "about" || target === "all") setText("");
      if (target === "file" || target === "all") setAttached(parseFiles(JSON.stringify(j.files ?? [])));
      if (target === "all") {
        setSections([]);
        setCompanyAvailable(null); setCompanyPending(false); setHubspotAvailable(false);
        setConfirmStartOver(false);
        setPhase("empty");
        push("Started over", "Your sources and sections are cleared — draft again from a new source.");
      } else {
        push("Source removed", target === "website" ? "Website removed." : target === "about" ? "About text removed." : "File removed.");
      }
    } catch (e) {
      push("Could not remove the source", e instanceof Error ? e.message : "Try again.");
    } finally {
      setClearing(null);
    }
  }

  // Removing a file from a filled Hub persists the removal at once;
  // in the empty state there is nothing saved yet, so local-only.
  function removeFile(f: AttachedFile) {
    setAttached(attached.filter((a) => !(a.name === f.name && a.size === f.size)));
    if (phase === "filled") clearSource("file", f.name);
  }

  async function addCustomSection() {
    if (!newTitle.trim() || !newBody.trim()) { push("Title and body needed", "Give the section a title and some text."); return; }
    const section: AiSection = { id: `custom-${Date.now()}`, title: newTitle.trim().slice(0, 100), body: newBody.trim().slice(0, 5000), source: "edited", custom: true, editedBy: "you", basedOn: "Based on your edits", updatedAt: new Date().toISOString() };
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
          <span className="block text-xs text-[#73726c] dark:text-[#a3a29b]">PDF, PPTX, DOCX and text files are read into your context; a file we can&apos;t read is listed by name</span>
        </span>
        <input ref={fileRef} type="file" accept={ACCEPT} multiple className="hidden" onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ""; }} />
      </div>
      {attached.length > 0 && (
        <ul className="mt-3 space-y-2">
          {attached.map((f) => (
            <li key={`${f.name}-${f.size}`} className="flex items-center gap-2 rounded-lg border border-[#e5e5e2] bg-white px-3 py-2 text-sm dark:border-[#2c2c2a] dark:bg-[#1a1a19]">
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-[#73726c]" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" /></svg>
              <span className="min-w-0 flex-1 truncate" title={f.name}>{f.name}</span>
              <span className="shrink-0 text-xs text-[#73726c]">{f.content ? "Read into context · " : f.unreadable ? "Couldn't be read — listed by name · " : ""}{fmtSize(f.size)}</span>
              <button type="button" aria-label={`Remove ${f.name}`} onClick={() => removeFile(f)} className="shrink-0 rounded px-1 text-[#73726c] hover:text-black dark:hover:text-white">×</button>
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
            {site.trim()
              ? "It may take a minute for BeeBlast to read your website. You can leave and come back."
              : "BeeBlast is drafting from your description and files. You can leave and come back."}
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
                  {step === "Analyzing"
                    ? site.trim() ? `Analyzing ${domainOf(site) || "your website"}…` : "Using your description…"
                    : `${step}…`}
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
    // BF-05a: this checklist may only claim steps that actually ran.
    // Every row is computed from the draft response — whether the
    // website was given and reached, and whether each section really
    // came back with content. Anything else shows as an honest
    // "nothing yet" row, never a green "Complete".
    const bodyOf = (title: string) => sections.find((s) => s.title === title)?.body ?? "";
    const personasSection = sections.find((s) => s.title === "Buyer Personas");
    const readyRows: { label: string; done: boolean }[] = [
      site.trim()
        ? draftReachable === false
          ? { label: `Couldn't reach ${domainOf(site) || "your website"} — drafted from what you gave us`, done: false }
          : { label: `Analyzed ${domainOf(site) || "your website"}: Complete`, done: true }
        : { label: "No website provided — used your description", done: false },
      bodyOf("Ideal Customer Profile")
        ? { label: "Defined ICP: Complete", done: true }
        : { label: "Defined ICP — nothing in your sources yet", done: false },
      personasSection?.body || personasSection?.subsections?.length
        ? { label: "Mapped buyers: Complete", done: true }
        : { label: "Mapped buyers — nothing in your sources yet", done: false },
      bodyOf("Interest Signals")
        ? { label: "Found buying signals: Complete", done: true }
        : { label: "Found buying signals — nothing in your sources yet", done: false },
      bodyOf("Company Description")
        ? { label: "Company products and description: Complete", done: true }
        : { label: "Company products and description — nothing in your sources yet", done: false },
    ];
    return (
      <div className="mx-auto max-w-[460px] pt-6">
        <div className="rounded-xl border border-[#e5e5e2] bg-white px-6 py-7 text-center dark:border-[#2c2c2a] dark:bg-[#1a1a19]">
          <h1 className="text-[22px] font-semibold tracking-tight">Your draft is ready</h1>
          <p className="mx-auto mt-2 max-w-[400px] text-sm text-[#73726c] dark:text-[#a3a29b]">
            Review the details to make sure everything looks right.
          </p>
          {draftNote && <p className="mx-auto mt-3 max-w-[400px] rounded-lg bg-[#fdf6e3] px-3 py-2 text-left text-sm text-[#7a5b00]">{draftNote}</p>}
          <ul className="mx-auto mt-6 max-w-[340px] space-y-3 text-left text-sm">
            {readyRows.map((row) => (
              <li key={row.label} className="flex items-center gap-3">
                {row.done ? (
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0a7a44] text-xs text-white">✓</span>
                ) : (
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#d9d9d6] text-xs text-[#a3a29b]">–</span>
                )}
                <span className={row.done ? "" : "text-[#73726c] dark:text-[#a3a29b]"}>{row.label}</span>
              </li>
            ))}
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

  // Sources line + late-source offers (first amendment): only the
  // sources that actually contributed are named; HubSpot stops being
  // named for future drafts once it is disconnected.
  const sourceBits: string[] = [];
  if (srcState.used.website) sourceBits.push("your website");
  if (srcState.used.hubspot && hubspotConnected) sourceBits.push("your HubSpot customers");
  if (srcState.used.companyJobId) sourceBits.push("company data");
  const sourcesLine = sourceBits.length
    ? `Drafted from ${sourceBits.length > 1 ? `${sourceBits.slice(0, -1).join(", ")} and ${sourceBits[sourceBits.length - 1]}` : sourceBits[0]}.`
    : "";
  const showHubspotOffer = hubspotAvailable && !srcState.used.hubspot && !srcState.dismissed.hubspot;
  const showCompanyOffer = !!companyAvailable && srcState.used.companyJobId !== companyAvailable.jobId && !srcState.dismissed.company;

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
            <p className="mt-1 text-sm text-[#73726c] dark:text-[#a3a29b]">
              Hub status: sections drafted ✓ · targeting fields {targetingDone ? "filled ✓" : "partly filled"}.
            </p>
            {sourcesLine && <p className="mt-1 text-sm text-[#73726c] dark:text-[#a3a29b]">{sourcesLine}</p>}
            {companyPending && !companyAvailable && <p className="mt-1 text-sm text-[#73726c] dark:text-[#a3a29b]">Company data is still being gathered for {domainOf(site) || "your website"}. When it arrives, you can choose which sections it improves.</p>}
            {showHubspotOffer && offerCard("hubspot", "New source available — HubSpot", "Your HubSpot contacts can sharpen this hub — your real customers beat guesses. Choose the sections it may re-draft.")}
            {showCompanyOffer && companyAvailable && offerCard("company", "New source available — Company data", `Company data for ${companyAvailable.domain} has arrived (industry, size, headquarters, LinkedIn). Choose the sections it may re-draft.`)}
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
              {sections.map((s) => {
                const subs = s.subsections ?? [];
                const filter = subFilter[s.id] ?? "all";
                const attr = sectionAttribution(s);
                return (
                <section key={s.id} id={`section-${s.id}`} className="rounded-xl border border-[#e5e5e2] bg-white px-5 py-4 dark:border-[#2c2c2a] dark:bg-[#1a1a19]">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-base font-semibold">{s.title}</h2>
                    <div className="relative flex shrink-0 items-center gap-1" data-hub-section-menu>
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
                        <div className="absolute right-0 top-9 z-10 min-w-[180px] rounded-lg border border-[#e5e5e2] bg-white py-1 shadow-lg dark:border-[#2c2c2a] dark:bg-[#1a1a19]" onClick={(e) => e.stopPropagation()}>
                          <button type="button" className="block w-full px-3 py-2 text-left text-sm hover:bg-[#f5f5f2] dark:hover:bg-[#2c2c2a]" onClick={() => { setOpenMenu(null); setConfirmDelete(null); setEditing(s); setEditBody(s.body); }}>Edit section</button>
                          <button type="button" className="block w-full px-3 py-2 text-left text-sm hover:bg-[#f5f5f2] dark:hover:bg-[#2c2c2a]" onClick={() => { setOpenMenu(null); setConfirmDelete(null); openSubModal("add", s); }}>Add subsection</button>
                          {s.custom ? (
                            <button type="button" className="block w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-[#f5f5f2] dark:hover:bg-[#2c2c2a]" onClick={() => { if (confirmDelete === s.id) { setOpenMenu(null); setConfirmDelete(null); deleteSection(s.id); } else { setConfirmDelete(s.id); } }}>
                              {confirmDelete === s.id ? "Click again to delete" : "Delete section"}
                            </button>
                          ) : (
                            <button type="button" className="block w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-[#f5f5f2] dark:hover:bg-[#2c2c2a]" onClick={() => { if (confirmDelete === s.id) { setOpenMenu(null); setConfirmDelete(null); clearSection(s.id); } else { setConfirmDelete(s.id); } }}>
                              {confirmDelete === s.id ? "Click again to clear" : "Clear section"}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  {filter === "all" && (s.body ? (
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed">{s.body}</p>
                  ) : (
                    <p className="mt-2 text-sm italic text-[#a3a29b]">This section is empty. Save &amp; draft again to fill it from your sources.</p>
                  ))}
                  {s.title === "Company Description" && (
                    <OfferFields inputs={inputs} onSave={(k, v) => saveStandardFields({ [k]: v })} />
                  )}
                  {s.title === "Ideal Customer Profile" && (
                    <TargetingFields inputs={inputs} onSave={(k, v) => saveStandardFields({ [k]: v })} />
                  )}
                  {subs.length > 0 && (
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <button
                        type="button" onClick={() => setSubFilter((prev) => ({ ...prev, [s.id]: "all" }))}
                        className={`rounded-full border px-2.5 py-1 text-xs font-medium ${filter === "all" ? "border-[#0a7a44] bg-[#eef4ea] text-[#0a7a44] dark:bg-[#1d2b1d]" : "border-[#d9d9d6] text-[#73726c] hover:border-[#0a7a44] dark:border-[#3a3a38]"}`}
                      >Show all</button>
                      {subs.map((sub) => (
                        <button
                          key={sub.id} type="button" onClick={() => setSubFilter((prev) => ({ ...prev, [s.id]: sub.id }))}
                          className={`rounded-full border px-2.5 py-1 text-xs font-medium ${filter === sub.id ? "border-[#0a7a44] bg-[#eef4ea] text-[#0a7a44] dark:bg-[#1d2b1d]" : "border-[#d9d9d6] text-[#73726c] hover:border-[#0a7a44] dark:border-[#3a3a38]"}`}
                        >{sub.title}</button>
                      ))}
                      <button
                        type="button" onClick={() => openSubModal("add", s)} disabled={subs.length >= MAX_SUBSECTIONS}
                        title={subs.length >= MAX_SUBSECTIONS ? `Up to ${MAX_SUBSECTIONS} subsections per section` : undefined}
                        className="rounded-full border border-dashed border-[#d9d9d6] px-2.5 py-1 text-xs font-medium text-[#73726c] hover:border-[#0a7a44] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#3a3a38]"
                      >+ Add subsection</button>
                    </div>
                  )}
                  {subs.length >= MAX_SUBSECTIONS && (
                    <p className="mt-1.5 text-xs text-[#73726c]">Up to {MAX_SUBSECTIONS} subsections per section — remove one to add another.</p>
                  )}
                  {subs.filter((sub) => filter === "all" || filter === sub.id).map((sub) => {
                    const subKey = `sub:${s.id}:${sub.id}`;
                    return (
                      <div key={sub.id} className="mt-4 border-t border-[#f0f0ed] pt-3 dark:border-[#2c2c2a]">
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="text-sm font-semibold">{sub.title}</h3>
                          <div className="relative flex shrink-0 items-center gap-1" data-hub-section-menu>
                            <button
                              type="button" aria-label={`Actions for ${sub.title}`}
                              onClick={(e) => { e.stopPropagation(); setOpenMenu(openMenu === subKey ? null : subKey); }}
                              className="rounded px-2 py-1 text-[#73726c] hover:bg-[#f5f5f2] hover:text-black dark:hover:bg-[#2c2c2a] dark:hover:text-white"
                            >⋯</button>
                            <button
                              type="button" onClick={() => openSubModal("edit", s, sub)}
                              className="rounded-lg border border-[#d9d9d6] px-3 py-1 text-sm font-medium hover:border-[#0a7a44] dark:border-[#3a3a38]"
                            >Edit</button>
                            {openMenu === subKey && (
                              <div className="absolute right-0 top-9 z-10 min-w-[180px] rounded-lg border border-[#e5e5e2] bg-white py-1 shadow-lg dark:border-[#2c2c2a] dark:bg-[#1a1a19]" onClick={(e) => e.stopPropagation()}>
                                <button type="button" className="block w-full px-3 py-2 text-left text-sm hover:bg-[#f5f5f2] dark:hover:bg-[#2c2c2a]" onClick={() => { setOpenMenu(null); setConfirmDelete(null); openSubModal("edit", s, sub); }}>Edit subsection</button>
                                <button type="button" className="block w-full px-3 py-2 text-left text-sm hover:bg-[#f5f5f2] dark:hover:bg-[#2c2c2a]" onClick={() => { setOpenMenu(null); setConfirmDelete(null); openSubModal("rename", s, sub); }}>Rename subsection</button>
                                <button type="button" className="block w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-[#f5f5f2] dark:hover:bg-[#2c2c2a]" onClick={() => { if (confirmDelete === subKey) { setOpenMenu(null); setConfirmDelete(null); deleteSubsection(s, sub); } else { setConfirmDelete(subKey); } }}>
                                  {confirmDelete === subKey ? "Click again to delete" : "Delete subsection"}
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                        <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed">{sub.body}</p>
                        <p className="mt-2 text-xs text-[#a3a29b]">
                          {sub.editedBy === "you" ? "Edited by you" : "Edited by BeeBlast AI"} · {sub.basedOn} · {relativeTime(sub.updatedAt)}
                        </p>
                      </div>
                    );
                  })}
                  <p className="mt-3 border-t border-[#f0f0ed] pt-2 text-xs text-[#a3a29b] dark:border-[#2c2c2a]">
                    {s.source === "empty" ? <>Empty — not filled yet · {fmtDate(s.updatedAt)}</> : <>{attr.editedBy === "you" ? "Edited by you" : "Edited by BeeBlast AI"} · {attr.basedOn} · {relativeTime(s.updatedAt)}</>}
                  </p>
                </section>
                );
              })}
            </div>
            {fieldSave !== "idle" && (
              <p className="mt-2 text-xs text-[#73726c] dark:text-[#a3a29b]" role="status">
                {fieldSave === "saving" ? "Saving…" : fieldSave === "saved" ? "Saved ✓ — free, always." : `Couldn't save: ${fieldError ?? "try again."}`}
              </p>
            )}
            <details className="mt-6 rounded-xl border border-[#e5e5e2] bg-white px-5 py-4 dark:border-[#2c2c2a] dark:bg-[#1a1a19]">
              <summary className="cursor-pointer text-sm font-medium">Website &amp; files — change the source and draft again</summary>
              <div className="mt-4">
                {websiteField}
                {site.trim() && (
                  <button type="button" onClick={() => clearSource("website")} disabled={clearing === "website"} className="mt-2 text-sm font-medium text-red-600 underline disabled:opacity-50">
                    {clearing === "website" ? "Removing…" : "Remove website"}
                  </button>
                )}
                <div className="mt-5 flex items-center gap-3 text-xs text-[#73726c] dark:text-[#a3a29b]" aria-hidden="true">
                  <span className="h-px flex-1 bg-[#e5e5e2] dark:bg-[#2c2c2a]" />
                  <span>or add context</span>
                  <span className="h-px flex-1 bg-[#e5e5e2] dark:bg-[#2c2c2a]" />
                </div>
                {dropZone}
                {aboutField}
                {text.trim() && (
                  <button type="button" onClick={() => clearSource("about")} disabled={clearing === "about"} className="mt-2 text-sm font-medium text-red-600 underline disabled:opacity-50">
                    {clearing === "about" ? "Removing…" : "Remove about text"}
                  </button>
                )}
                <button
                  type="button" onClick={saveWebsiteAndRedraft} disabled={busy}
                  className={`mt-5 w-full rounded-lg px-4 py-2.5 text-sm font-medium text-white ${CLAY_BLUE} disabled:cursor-not-allowed disabled:opacity-50`}
                >
                  {busy ? "Drafting…" : "Save & draft again"}
                </button>
                <p className="mt-2 text-xs text-[#73726c] dark:text-[#a3a29b]">Drafting again replaces the sections still marked as drafts. Sections you edited are kept.</p>
                <div className="mt-4 border-t border-[#f0f0ed] pt-3 dark:border-[#2c2c2a]">
                  <button
                    type="button" onClick={() => { if (confirmStartOver) clearSource("all"); else setConfirmStartOver(true); }} disabled={clearing === "all"}
                    className="text-sm font-medium text-red-600 underline disabled:opacity-50"
                  >
                    {clearing === "all" ? "Clearing…" : confirmStartOver ? "Clear everything? Click again to start over" : "Start over — clear all sources and sections"}
                  </button>
                  <p className="mt-1 text-xs text-[#73726c] dark:text-[#a3a29b]">Removes your website, about text, files and every section, and returns the Hub to its first-time empty state.</p>
                </div>
              </div>
            </details>
            <details className="mt-6 rounded-xl border border-[#e5e5e2] bg-white px-5 py-4 dark:border-[#2c2c2a] dark:bg-[#1a1a19]">
              <summary className="cursor-pointer text-sm font-medium">Sources — where this hub was drafted from</summary>
              <ul className="mt-3 space-y-3 text-sm">
                <li>
                  <span className="font-medium">Website</span>
                  <span className="block text-xs text-[#73726c] dark:text-[#a3a29b]">{srcState.used.website ? `Included — drafted from ${srcState.used.website}` : "Not used yet — add a website above and draft again."}</span>
                </li>
                <li>
                  <span className="font-medium">HubSpot</span>
                  <span className="block text-xs text-[#73726c] dark:text-[#a3a29b]">
                    {!hubspotConnected ? <>Not connected — <a href="/app/settings/connections" className="font-medium text-[#0a7a44] underline">connect HubSpot</a> to draft from your real customers.</>
                      : srcState.used.hubspot ? "Included — your contacts shaped the ICP and buyer personas."
                      : hubspotAvailable && srcState.dismissed.hubspot ? <>Available — you dismissed it. <button type="button" onClick={() => reopenOffer("hubspot")} className="font-medium text-[#0a7a44] underline">Review it again</button></>
                      : hubspotAvailable ? "Available — choose sections in the offer above."
                      : "Connected — no contacts found to fold in."}
                  </span>
                </li>
                <li>
                  <span className="font-medium">Company data</span>
                  <span className="block text-xs text-[#73726c] dark:text-[#a3a29b]">
                    {srcState.used.companyJobId ? `Included — data for ${srcState.used.companyDomain ?? "your domain"}.`
                      : companyAvailable && srcState.dismissed.company ? <>Available — you dismissed it. <button type="button" onClick={() => reopenOffer("company")} className="font-medium text-[#0a7a44] underline">Review it again</button></>
                      : companyAvailable ? "Available — choose sections in the offer above."
                      : companyPending ? "Being gathered — you'll get the offer when it lands."
                      : "Not gathered yet — it runs when you draft from a website."}
                  </span>
                </li>
              </ul>
            </details>
          </div>
          <aside>
            <p className="text-sm font-semibold">Keep building</p>
            <p className="mt-1 text-sm text-[#73726c] dark:text-[#a3a29b]">Add documents or describe your business to deepen BeeBlast&apos;s understanding.</p>
            <div className="mt-3 space-y-3">
              <div className="rounded-xl border border-[#e5e5e2] bg-white p-4 dark:border-[#2c2c2a] dark:bg-[#1a1a19]">
                <p className="text-sm font-medium">Refine your context</p>
                <p className="mt-0.5 text-xs text-[#73726c] dark:text-[#a3a29b]">Chat with BeeBlast to sharpen your sections — describe the change or attach a deck. You approve every edit before it is saved.</p>
                <button
                  type="button"
                  onClick={() => setChatOpen(true)}
                  className="mt-2 text-sm font-medium text-[#0a7a44] underline"
                >Refine with chat</button>
              </div>
              <div className="rounded-xl border border-[#e5e5e2] bg-white p-4 dark:border-[#2c2c2a] dark:bg-[#1a1a19]">
                <p className="text-sm font-medium">Upload anything</p>
                <p className="mt-0.5 text-xs text-[#73726c] dark:text-[#a3a29b]">Pitch decks, briefs, call notes and documents are read into your context.</p>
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
        {subModal && (
          <SubsectionModal
            mode={subModal.mode}
            sectionTitle={sections.find((s) => s.id === subModal.sectionId)?.title ?? ""}
            subTitle={subModal.title}
            title={subModal.title}
            setTitle={(v) => setSubModal((prev) => prev ? { ...prev, title: v } : prev)}
            body={subModal.body}
            setBody={(v) => setSubModal((prev) => prev ? { ...prev, body: v } : prev)}
            onCancel={() => setSubModal(null)}
            onSave={saveSubModal}
          />
        )}
        {chatOpen && (
          <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={() => setChatOpen(false)}>
            <div className="flex h-full w-full max-w-[420px] flex-col bg-white shadow-xl dark:bg-[#1a1a19]" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Refine your context">
              <div className="flex items-center justify-between border-b border-[#e5e5e2] px-5 py-4 dark:border-[#2c2c2a]">
                <div>
                  <h2 className="text-base font-semibold">Refine your context</h2>
                  <p className="text-xs text-[#73726c] dark:text-[#a3a29b]">BeeBlast proposes edits — nothing is saved until you apply it. Refining is free.</p>
                </div>
                <button type="button" aria-label="Close chat" onClick={() => setChatOpen(false)} className="rounded px-2 py-1 text-[#73726c] hover:text-black dark:hover:text-white">×</button>
              </div>
              {chatConfigured === false ? (
                <div className="flex-1 px-5 py-6">
                  <p className="rounded-lg bg-[#fdf6e3] px-4 py-3 text-sm text-[#7a5b00] dark:bg-[#2e2410] dark:text-[#e8c96a]">
                    Refine chat isn&apos;t set up on this deployment yet. Your Knowledge Hub still works — edit any section directly, or draft again from your sources.
                  </p>
                </div>
              ) : (
                <>
                  <div ref={chatScrollRef} className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
                    {chatMessages.length === 0 && proposals.length === 0 && (
                      <p className="text-sm text-[#73726c] dark:text-[#a3a29b]">
                        Tell me what to sharpen — for example, &ldquo;make the ICP about engineering firms in the North West&rdquo; — or attach a pitch deck and ask me to use it. I&apos;ll draft the change here for your review.
                      </p>
                    )}
                    {chatMessages.map((m, i) => (
                      <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
                        <div className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${m.role === "user" ? "bg-[#0a7a44] text-white" : m.error ? "border border-[#e5b4b0] bg-[#fdf1f0] text-[#8c2b26] dark:border-[#5a2d2a] dark:bg-[#2a1716] dark:text-[#e5a49f]" : "bg-[#f5f5f2] dark:bg-[#2c2c2a]"}`}>
                          {m.text}
                        </div>
                      </div>
                    ))}
                    {chatBusy && <p className="text-sm text-[#a3a29b]">BeeBlast is thinking…</p>}
                    {proposals.map((p) => (
                      <div key={p.id} className="rounded-xl border border-[#bcd8c3] bg-[#f2f8f1] px-4 py-3 dark:border-[#2c4a34] dark:bg-[#16241a]">
                        <p className="text-xs font-semibold uppercase tracking-wide text-[#0a7a44]">
                          {p.action === "replace_section" ? `Replace · ${p.sectionTitle}` : p.action === "add_subsection" ? `New subsection in ${p.sectionTitle} · ${p.title ?? ""}` : `Update subsection · ${p.subsectionTitle ?? ""} (${p.sectionTitle})`}
                        </p>
                        <p className="mt-2 max-h-40 overflow-y-auto whitespace-pre-line text-sm leading-relaxed">{p.body}</p>
                        {p.status === "pending" ? (
                          <div className="mt-3 flex gap-2">
                            <button type="button" onClick={() => applyProposal(p)} className={`rounded-lg px-3 py-1.5 text-sm font-medium text-white ${CLAY_BLUE}`}>Apply</button>
                            <button type="button" onClick={() => discardProposal(p)} className="rounded-lg border border-[#d9d9d6] px-3 py-1.5 text-sm font-medium dark:border-[#3a3a38]">Discard</button>
                          </div>
                        ) : (
                          <p className="mt-3 text-xs font-medium text-[#73726c]">{p.status === "applied" ? "Applied ✓ — your hub was updated." : "Discarded — nothing changed."}</p>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="border-t border-[#e5e5e2] px-5 py-4 dark:border-[#2c2c2a]">
                    {(chatAttachment || chatAttachFailed) && (
                      <div className="mb-2 flex items-center gap-2 text-xs">
                        <span className="min-w-0 flex-1 truncate rounded-lg bg-[#f5f5f2] px-2.5 py-1.5 dark:bg-[#2c2c2a]">
                          {chatAttachment ? `📎 ${chatAttachment.name} — read, will be sent with your message` : `📎 ${chatAttachFailed} — couldn't be read, so it won't be sent`}
                        </span>
                        <button type="button" aria-label="Remove attachment" onClick={() => { setChatAttachment(null); setChatAttachFailed(null); }} className="rounded px-1 text-[#73726c] hover:text-black dark:hover:text-white">×</button>
                      </div>
                    )}
                    <div className="flex items-end gap-2">
                      <button
                        type="button" aria-label="Attach a document" disabled={chatAttachBusy}
                        onClick={() => chatFileRef.current?.click()}
                        className="rounded-lg border border-[#d9d9d6] px-3 py-2 text-sm font-medium disabled:opacity-50 dark:border-[#3a3a38]"
                      >{chatAttachBusy ? "Reading…" : "Attach"}</button>
                      <input ref={chatFileRef} type="file" accept={ACCEPT} className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) addChatFile(f); e.target.value = ""; }} />
                      <textarea
                        value={chatInput} onChange={(e) => setChatInput(e.target.value)} rows={2}
                        placeholder="Describe the change, or ask about your context…"
                        onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendChat(); } }}
                        className="min-w-0 flex-1 rounded-lg border border-[#d9d9d6] bg-white px-3 py-2 text-sm outline-none placeholder:text-[#a3a29b] focus:border-[#0a7a44] focus:ring-2 focus:ring-[#0a7a44]/20 dark:border-[#3a3a38] dark:bg-[#1a1a19]"
                      />
                      <button type="button" onClick={sendChat} disabled={chatBusy || !chatInput.trim()} className={`rounded-lg px-4 py-2 text-sm font-medium text-white ${CLAY_BLUE} disabled:cursor-not-allowed disabled:opacity-50`}>Send</button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ---- Empty state (AUD-208 card; Continue now drafts) ----
  // First run (hub-input Slice 2, brief §2 H1): the two doors have
  // equal weight — "Set up from my website" and "Skip for now" — and
  // Skip is recorded, so this screen never re-imposes itself. A
  // returning empty Hub (after Start over) shows the same screen.
  return (
    <div className="mx-auto max-w-[460px] pt-6">
      <div className="rounded-xl border border-[#e5e5e2] bg-white px-6 py-7 text-center dark:border-[#2c2c2a] dark:bg-[#1a1a19]">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eef4ea] text-[#0a7a44] dark:bg-[#1d2b1d]">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l1.8 4.7L18.5 9l-4.7 1.8L12 15.5l-1.8-4.7L5.5 9l4.7-1.3L12 3z" /><path d="M19 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8.8-2.2z" /></svg>
        </div>
        <h1 className="mt-4 text-[22px] font-semibold tracking-tight">{firstRun ? "First, teach BeeBlast about your business" : "BeeBlast works better when it knows your business"}</h1>
        <p className="mx-auto mt-2 max-w-[400px] text-sm text-[#73726c] dark:text-[#a3a29b]">
          {firstRun
            ? "It fills in your searches and your bookings, so you don't re-type the same answers."
            : "Give BeeBlast your website and a line about what you sell, and it drafts your company profile, ideal customer and buyer personas for you — yours to review, edit and refine here instead of starting from a blank page."}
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
            {busy ? "Drafting…" : firstRun ? "Set up from my website →" : "Continue →"}
          </button>
          <p className="mt-2 text-center text-xs text-[#73726c] dark:text-[#a3a29b]">Continue drafts your Knowledge Hub from what you add here — you review and edit every section.</p>
          {/* BF-05: nobody is trapped here. Skipping changes nothing —
              the Hub stays in Settings, fillable at any time. */}
          {firstRun ? (
            <button
              type="button" onClick={skipFirstRun}
              className="mt-3 w-full rounded-lg border border-[#d9d9d6] px-4 py-2.5 text-sm font-medium hover:border-[#0a7a44] dark:border-[#3a3a38]"
            >
              Skip for now
            </button>
          ) : (
            <a
              href="/app"
              className="mt-3 block text-center text-sm font-medium text-[#73726c] underline hover:text-black dark:text-[#a3a29b] dark:hover:text-white"
            >
              Skip for now
            </a>
          )}
        </div>
      </div>
      {editing && (
        <EditModal section={editing} body={editBody} setBody={setEditBody} onCancel={() => setEditing(null)} onSave={saveEdit} />
      )}
    </div>
  );
}
