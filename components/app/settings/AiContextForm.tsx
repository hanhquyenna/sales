"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { CLAY_BLUE, inputCls } from "./controls";
import { useToasts } from "../Toasts";
import { parseSections, MAX_SUBSECTIONS, type AiSection, type AiSubsection } from "@/lib/ai-context-draft";
import {
  STANDARD_FIELDS,
  STANDARD_FIELDS_BY_KEY,
  isStandardFieldEmpty,
  type StandardFieldState,
} from "@/lib/standard-input-defs";
import { FieldEditor, stateFor, parseStandardInputs } from "./StandardFieldEditors";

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

const DRAFT_STEPS = ["Reading", "Finding who you sell to", "Finding who buys", "Finding signs they're ready to buy"];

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

// The edit modal lives at module level on purpose: defined inside the
// form component it gets a new identity on every render, React remounts
// it on each keystroke, and the textarea loses focus after one character
// (found in verification: a section "edit" saved a single character).
function EditModal({ section, body, setBody, onCancel, onSave }: { section: AiSection; body: string; setBody: (v: string) => void; onCancel: () => void; onSave: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onCancel}>
      <div className="w-full max-w-[520px] rounded-xl bg-white p-6 shadow-xl dark:bg-[#1a1a19]" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-base font-semibold">Edit {sectionLabel(section.title)}</h2>
        <label className="mt-4 block">
          <textarea aria-label={sectionLabel(section.title)} value={body} onChange={(e) => setBody(e.target.value)} rows={10} className="mt-1.5 w-full rounded-lg border border-[#d9d9d6] bg-white px-3 py-2 text-sm outline-none placeholder:text-[#a3a29b] focus:border-[#0a7a44] focus:ring-2 focus:ring-[#0a7a44]/20 dark:border-[#3a3a38] dark:bg-[#1a1a19]" />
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
  const heading = mode === "add" ? `Add to ${sectionLabel(sectionTitle)}` : mode === "rename" ? "Rename" : `Edit ${subTitle}`;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onCancel}>
      <div className="w-full max-w-[520px] rounded-xl bg-white p-6 shadow-xl dark:bg-[#1a1a19]" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-base font-semibold">{heading}</h2>
        {mode !== "edit" && (
          <label className="mt-4 block">
            <span className="text-sm font-medium">Title</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Sales Directors and Leaders" className="mt-1.5 w-full rounded-lg border border-[#d9d9d6] bg-white px-3 py-2 text-sm outline-none placeholder:text-[#a3a29b] focus:border-[#0a7a44] focus:ring-2 focus:ring-[#0a7a44]/20 dark:border-[#3a3a38] dark:bg-[#1a1a19]" />
          </label>
        )}
        {mode !== "rename" && (
          <label className="mt-4 block">
            <span className="text-sm font-medium">Text</span>
            <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={8} placeholder={"Job titles:\n• …\n\nWhy they buy:\n• …"} className="mt-1.5 w-full rounded-lg border border-[#d9d9d6] bg-white px-3 py-2 text-sm outline-none placeholder:text-[#a3a29b] focus:border-[#0a7a44] focus:ring-2 focus:ring-[#0a7a44]/20 dark:border-[#3a3a38] dark:bg-[#1a1a19]" />
          </label>
        )}
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="rounded-lg border border-[#d9d9d6] px-4 py-2 text-sm font-medium dark:border-[#3a3a38]">Cancel</button>
          <button type="button" onClick={onSave} className={`rounded-lg px-4 py-2 text-sm font-medium text-white ${CLAY_BLUE}`}>{mode === "add" ? "Add" : "Save"}</button>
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
      <p className="text-sm font-semibold">What you offer</p>
      <div className="mt-3 space-y-4">
        {defs.map((def) => (
          <FieldEditor key={def.key} def={def} state={stateFor(inputs, def)} onSave={onSave} plain />
        ))}
      </div>
    </div>
  );
}

// Plain names for the five built-in sections. The stored titles stay
// as they are (code and drafts key on them); only the screen changes.
const SECTION_LABEL: Record<string, string> = {
  "Company Description": "Your company",
  "Ideal Customer Profile": "Who you sell to",
  "Buyer Personas": "Who buys",
  "Interest Signals": "Signs they're ready to buy",
  "End Market": "Markets you sell into",
};
function sectionLabel(title: string): string {
  return SECTION_LABEL[title] ?? title;
}

// Links to public profiles are read as extra pages; the first plain
// website link becomes the company website.
const PROFILE_HOSTS = /(^|\.)(linkedin\.com|crunchbase\.com|g2\.com|capterra\.com|producthunt\.com|twitter\.com|x\.com|facebook\.com|instagram\.com|youtube\.com|medium\.com|substack\.com|notion\.site|docs\.google\.com)$/i;
// "https://www.linkedin.com/company/acme/" -> "linkedin.com/company/acme"
function linkName(v: string): string {
  try {
    const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
    return `${u.hostname.replace(/^www\./, "")}${u.pathname !== "/" ? u.pathname.replace(/\/$/, "") : ""}`.slice(0, 120);
  } catch { return v; }
}
function isLinkedIn(v: string): boolean {
  return /(^|\.)linkedin\.com/i.test(linkName(v));
}
// The saved link rows fill the LinkedIn / other-page fields on load.
function linkFieldValue(rows: { name: string; type: string }[], linkedin: boolean): string {
  const row = rows.find((r) => r.type === "link" && isLinkedIn(r.name) === linkedin);
  return row ? `https://${row.name}` : "";
}
function looksLikeLink(v: string): boolean {
  return !/\s/.test(v) && /^(https?:\/\/)?[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?(\/\S*)?$/i.test(v);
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
      <p className="text-sm font-semibold">Who to target</p>
      <div className="mt-3 space-y-4">
        {defs.filter((d) => !["suppression", "disqualifiers"].includes(d.key)).map((def) => (
          <FieldEditor key={def.key} def={def} state={stateFor(inputs, def)} onSave={onSave} plain />
        ))}
        <FieldEditor def={byKey("suppression")} state={stateFor(inputs, byKey("suppression"))} onSave={onSave} plain />
        <FieldEditor def={byKey("disqualifiers")} state={stateFor(inputs, byKey("disqualifiers"))} onSave={onSave} plain />
      </div>
      {hasTargeting && (
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/app/find/companies?fromIcp=1" className="flex h-8 items-center rounded-md border border-[#e5e5e2] bg-white px-3 text-sm font-medium hover:bg-[#f9f8f6] dark:border-[#2c2c2a] dark:bg-transparent">
            Find companies like this
          </Link>
          <Link href="/app/find/people?fromIcp=1" className="flex h-8 items-center rounded-md border border-[#e5e5e2] bg-white px-3 text-sm font-medium hover:bg-[#f9f8f6] dark:border-[#2c2c2a] dark:bg-transparent">
            Find people like this
          </Link>
        </div>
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
  // The one paste box: a link or a few lines of text.
  const [webIn, setWebIn] = useState(website);
  const [liIn, setLiIn] = useState(() => linkFieldValue(parseFiles(files), true));
  const [otherIn, setOtherIn] = useState(() => linkFieldValue(parseFiles(files), false));
  const [linkBusy, setLinkBusy] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [rowNote, setRowNote] = useState<Record<string, { ok: boolean; msg: string }>>({});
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
      if (next.length >= MAX_FILES) { push("Too many files", `Up to ${MAX_FILES}.`); break; }
      if (f.size > MAX_BYTES) { push("File too large", `${f.name} is over 10 MB.`); continue; }
      if (next.some((a) => a.name === f.name && a.size === f.size)) continue;
      next.push(await readFileForContext(f));
    }
    setAttached(next);
    return next;
  }

  async function saveSections(next: AiSection[]) {
    const res = await fetch("/api/settings/workspace", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ aiSections: next }),
    });
    if (!res.ok) throw new Error("Save failed");
    setSections(next);
  }

  async function runDraft(over?: { site?: string; text?: string; attached?: AttachedFile[] }) {
    const site_ = over?.site ?? site;
    const text_ = over?.text ?? text;
    const attached_ = over?.attached ?? attached;
    // AUD-269: persist the sources FIRST, before the nothing-to-draft
    // check — clearing the last source by hand must save the clear.
    setBusy(true);
    try {
      const saveRes = await fetch("/api/settings/workspace", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aiWebsite: site_, aiContext: text_, aiFiles: attached_ }),
      });
      if (!saveRes.ok) throw new Error("Save failed");
    } catch {
      setBusy(false);
      push("Couldn't save", "Try again.");
      return;
    }
    if (!site_.trim() && !text_.trim() && attached_.filter((a) => a.content).length === 0) {
      setBusy(false);
      push("Nothing to read yet", "Paste a link or write a few lines first.");
      return;
    }
    setDraftNote("");
    setPhase("learning");
    try {
      const res = await fetch("/api/settings/ai-context/draft", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ website: site_, about: text_, fileTexts: attached_.map((a) => a.content).filter(Boolean) }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || "Try again.");
      const next = parseSections(JSON.stringify(j.sections || []));
      setSections(next);
      if (j.aiSources) {
        setSrcState(j.aiSources as SourcesState);
        if ((j.aiSources as SourcesState).used.hubspot) setHubspotAvailable(false);
        if ((j.aiSources as SourcesState).used.companyJobId) setCompanyAvailable(null);
      }
      setCompanyPending(!!j.companyPending);
      if (site_.trim()) {
        setRowNote((prev) => ({
          ...prev,
          website: j.reachable === false
            ? { ok: false, msg: `We couldn't open ${domainOf(site_)}. Copy the text from your homepage into "A few lines" below.` }
            : { ok: true, msg: "Read" },
        }));
      }
      setPhase("filled");
      push("Filled in", "Check each part and change anything that's off.");
      // The draft writes the targeting fields server-side (T1–T5 from
      // the sources) — refresh the editors so they show the new values.
      fetch("/api/settings/ai-context")
        .then((r) => r.json())
        .then((fj) => { if (fj.fields) setInputs(fj.fields as Record<string, StandardFieldState>); })
        .catch(() => { /* editors keep their pre-draft values until reload */ });
    } catch (e) {
      setPhase(sections.length > 0 ? "filled" : "empty");
      push("Couldn't fill this in", e instanceof Error ? e.message : "Try again.");
    } finally {
      setBusy(false);
    }
  }

  // Every source has its own field: website, LinkedIn page, any other
  // page, files and a few lines of text. "Fill in" reads them all and
  // refills the Hub; each field says whether it was read.
  async function readLink(url: string): Promise<{ row?: AttachedFile; error?: string }> {
    try {
      const res = await fetch("/api/settings/ai-context/read-link", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) return { error: j.error || "That link can't be read." };
      if (!j.readable) return { error: "blocked" };
      return { row: { name: String(j.name || linkName(url)), size: 0, type: "link", content: String(j.content) } };
    } catch {
      return { error: "That link can't be read right now. Try again." };
    }
  }

  async function fillFromBox() {
    const web = webIn.trim();
    const li = liIn.trim();
    const other = otherIn.trim();
    const notes: Record<string, { ok: boolean; msg: string }> = {};
    if (web && !looksLikeLink(web)) notes.website = { ok: false, msg: "That doesn't look like a website. Try something like yourcompany.com" };
    if (li && (!looksLikeLink(li) || !isLinkedIn(li))) notes.linkedin = { ok: false, msg: "Paste a LinkedIn link here, like linkedin.com/company/your-company" };
    if (other && !looksLikeLink(other)) notes.other = { ok: false, msg: "That doesn't look like a link." };
    if (Object.keys(notes).length) { setRowNote(notes); return; }

    setLinkBusy(true);
    setRowNote({});
    // Files stay; link rows are rebuilt from what the two link fields
    // hold now (a cleared field removes its page).
    let next = attached.filter((a) => a.type !== "link");
    for (const [key, val] of [["linkedin", li], ["other", other]] as const) {
      if (!val) continue;
      const existing = attached.find((a) => a.type === "link" && a.name === linkName(val));
      if (existing?.content) { next.push(existing); notes[key] = { ok: true, msg: "Read" }; continue; }
      const r = await readLink(val);
      if (r.row) { next.push(r.row); notes[key] = { ok: true, msg: "Read" }; }
      else notes[key] = {
        ok: false,
        msg: r.error === "blocked"
          ? `${key === "linkedin" ? "LinkedIn" : domainOf(val)} didn't let us read this page. Copy its text into "A few lines" below.`
          : r.error ?? "That link can't be read.",
      };
    }
    next = next.slice(-MAX_FILES);
    setLinkBusy(false);
    setRowNote(notes);
    if (Object.values(notes).some((n) => !n.ok)) setSourcesOpen(true);
    setSite(web);
    setAttached(next);
    await runDraft({ site: web, attached: next, text });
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
    if (sectionIds.length === 0) { push("Pick at least one", "Choose what to update."); return; }
    setOfferBusy(source);
    try {
      const res = await fetch("/api/settings/ai-context/apply-source", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source, sectionIds }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || "Try again.");
      setSections(parseSections(JSON.stringify(j.sections || [])));
      if (j.aiSources) setSrcState(j.aiSources as SourcesState);
      if (source === "hubspot") setHubspotAvailable(false);
      if (source === "company") { setCompanyAvailable(null); setCompanyPending(false); }
      const applied = Array.isArray(j.applied) ? j.applied.map((t: string) => sectionLabel(t)).join(", ") : "";
      push("Updated", applied);
    } catch (e) {
      push("Couldn't update", e instanceof Error ? e.message : "Try again.");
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
      if (!res.ok) throw new Error(j.error || "Try again.");
      if (j.aiSources) setSrcState(j.aiSources as SourcesState);
    } catch { push("Couldn't save", "Try again."); } finally { setOfferBusy(null); }
  }

  async function reopenOffer(source: OfferSource) {
    try {
      const res = await fetch("/api/settings/ai-context/source-offer", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source, action: "reopen" }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || "Try again.");
      if (j.aiSources) setSrcState(j.aiSources as SourcesState);
    } catch { push("Couldn't save", "Try again."); }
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
        {blurb && <p className="mt-0.5 text-sm">{blurb}</p>}
        <div className="mt-3 space-y-2">
          {sections.filter((s) => !s.custom).map((s) => {
            const edited = s.source === "edited";
            const checked = !edited && sel.includes(s.id);
            return (
              <label key={s.id} className="flex items-start gap-2 text-sm">
                <input
                  type="checkbox" disabled={edited} checked={checked}
                  onChange={(e) => setOfferSel((prev) => ({ ...prev, [source]: e.target.checked ? [...sel, s.id] : sel.filter((id) => id !== s.id) }))}
                  className="mt-0.5"
                />
                <span>{sectionLabel(s.title)}{edited && <span className="block text-xs">You changed this one, so we leave it.</span>}</span>
              </label>
            );
          })}
        </div>
        <div className="mt-4 flex gap-2">
          <button
            type="button" onClick={() => applySource(source)} disabled={offerBusy === source || sel.length === 0}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium text-white ${CLAY_BLUE} disabled:cursor-not-allowed disabled:opacity-50`}
          >
            {offerBusy === source ? "Updating…" : "Update"}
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
      push("Saved", sectionLabel(editing.title));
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
      if (!subModal.title.trim() || !subModal.body.trim()) { push("Add a title and some text", ""); return; }
      if ((section.subsections?.length ?? 0) >= MAX_SUBSECTIONS) { push("That's the limit", `Up to ${MAX_SUBSECTIONS} here.`); return; }
      const sub: AiSubsection = {
        id: `sub-${Date.now()}`,
        title: subModal.title.trim().slice(0, 100),
        body: subModal.body.trim().slice(0, 5000),
        editedBy: "you",
        basedOn: "Based on your edits",
        updatedAt: now,
      };
      const next = sections.map((s) => s.id === section.id ? { ...s, subsections: [...(s.subsections ?? []), sub] } : s);
      try { await saveSections(next); setSubModal(null); push("Added", sub.title); }
      catch { push("Save failed", "Try again."); }
      return;
    }
    const sub = (section.subsections ?? []).find((x) => x.id === subModal.subId);
    if (!sub) { setSubModal(null); return; }
    if (subModal.mode === "rename" && !subModal.title.trim()) { push("Add a title", ""); return; }
    if (subModal.mode === "edit" && !subModal.body.trim()) { push("Add some text", ""); return; }
    const next = sections.map((s) => s.id === section.id ? {
      ...s,
      subsections: (s.subsections ?? []).map((x) => x.id === sub.id
        ? subModal.mode === "rename"
          ? { ...x, title: subModal.title.trim().slice(0, 100), editedBy: "you" as const, basedOn: "Based on your edits", updatedAt: now }
          : { ...x, body: subModal.body.trim().slice(0, 5000), editedBy: "you" as const, basedOn: "Based on your edits", updatedAt: now }
        : x),
    } : s);
    try { await saveSections(next); setSubModal(null); push("Saved", sub.title); }
    catch { push("Save failed", "Try again."); }
  }

  async function deleteSubsection(section: AiSection, sub: AiSubsection) {
    const next = sections.map((s) => s.id === section.id ? { ...s, subsections: (s.subsections ?? []).filter((x) => x.id !== sub.id) } : s);
    try { await saveSections(next); push("Removed", sub.title); }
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
        failInChat(typeof j.error === "string" && j.error ? j.error : "Chat couldn't answer just now. Nothing changed. Try again.");
        return;
      }
      setChatConfigured(true);
      const hasReply = typeof j.reply === "string" && !!j.reply;
      const hasProposals = Array.isArray(j.proposals) && j.proposals.length > 0;
      if (!hasReply && !hasProposals) {
        failInChat("Chat couldn't answer just now. Nothing changed. Try again.");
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
        ? "Chat took too long. Nothing changed. Try again."
        : "Chat couldn't answer just now. Nothing changed. Try again.");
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
        const sub: AiSubsection = { id: `sub-${Date.now()}`, title: (p.title ?? "New part").slice(0, 100), body: p.body, editedBy: "ai", basedOn, updatedAt: now, keep: true };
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
      push("Saved", sectionLabel(p.sectionTitle));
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
    try { await saveSections(next); push("Removed", ""); } catch { push("Save failed", "Try again."); }
  }

  // AUD-267 — clear a built-in section back to empty: the section
  // stays in the five, body "" and source "empty", so the next draft
  // fills it again from the sources. Deleting/clearing is an explicit
  // user action — the only way an edited section disappears.
  async function clearSection(id: string) {
    const next = sections.map((s) => s.id === id ? { ...s, body: "", source: "empty" as const, editedBy: "ai" as const, basedOn: "Based on your website", subsections: undefined, updatedAt: new Date().toISOString() } : s);
    try { await saveSections(next); push("Cleared", ""); } catch { push("Save failed", "Try again."); }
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
      if (!res.ok) throw new Error(j.error || "Try again.");
      if (j.aiSources) setSrcState(j.aiSources as SourcesState);
      if (target === "website" || target === "all") setSite("");
      if (target === "about" || target === "all") setText("");
      if (target === "file" || target === "all") setAttached(parseFiles(JSON.stringify(j.files ?? [])));
      if (target === "all") {
        setSections([]);
        setCompanyAvailable(null); setCompanyPending(false); setHubspotAvailable(false);
        setConfirmStartOver(false);
        setPhase("empty");
        push("Cleared", "Paste a link to start again.");
      } else {
        push("Removed", "");
      }
    } catch (e) {
      push("Couldn't remove it", e instanceof Error ? e.message : "Try again.");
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
    if (!newTitle.trim() || !newBody.trim()) { push("Add a title and some text", ""); return; }
    const section: AiSection = { id: `custom-${Date.now()}`, title: newTitle.trim().slice(0, 100), body: newBody.trim().slice(0, 5000), source: "edited", custom: true, editedBy: "you", basedOn: "Based on your edits", updatedAt: new Date().toISOString() };
    try {
      await saveSections([...sections, section]);
      setAdding(false); setNewTitle(""); setNewBody("");
      push("Added", section.title);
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
          <span className="block text-sm font-medium">Drop a deck or document, or <span className="text-[#0a7a44] underline">browse</span></span>
        </span>
        <input ref={fileRef} type="file" accept={ACCEPT} multiple className="hidden" onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ""; }} />
      </div>
      {attached.length > 0 && (
        <ul className="mt-3 space-y-2">
          {attached.map((f) => (
            <li key={`${f.name}-${f.size}`} className="flex items-center gap-2 rounded-lg border border-[#e5e5e2] bg-white px-3 py-2 text-sm dark:border-[#2c2c2a] dark:bg-[#1a1a19]">
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-[#73726c]" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" /></svg>
              <span className="min-w-0 flex-1 truncate" title={f.name}>{f.name}</span>
              <span className={`shrink-0 text-xs ${f.unreadable ? "text-[#b42318]" : ""}`}>{f.unreadable ? "Couldn't read this" : f.type === "link" ? "Link" : fmtSize(f.size)}</span>
              <button type="button" aria-label={`Remove ${f.name}`} onClick={() => removeFile(f)} className="shrink-0 rounded px-1 text-[#73726c] hover:text-black dark:hover:text-white">×</button>
            </li>
          ))}
        </ul>
      )}
    </>
  );

  const busyAny = busy || linkBusy;
  const rowStatus = (key: string) => {
    const n = rowNote[key];
    if (!n) return null;
    return n.ok
      ? <span className="mt-1 block text-xs font-medium text-[#0a7a44]">✓ {n.msg}</span>
      : <span className="mt-1 block rounded-md bg-[#fdf6e3] px-2 py-1 text-xs text-[#7a5b00] dark:bg-[#2e2410] dark:text-[#e8c96a]">{n.msg}</span>;
  };
  const sourceRow = (key: string, label: string, value: string, set: (v: string) => void, placeholder: string, icon: ReactNode) => (
    <label className="block">
      <span className="flex items-center gap-2 text-sm font-medium">{icon}{label}</span>
      <input
        value={value}
        onChange={(e) => { set(e.target.value); setRowNote((prev) => { const n = { ...prev }; delete n[key]; return n; }); }}
        placeholder={placeholder}
        className={`${inputCls} mt-1.5 max-w-none`}
      />
      {rowStatus(key)}
    </label>
  );
  const globeIcon = <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.6 3.9 5.7 3.9 9s-1.4 6.4-3.9 9c-2.5-2.6-3.9-5.7-3.9-9S9.5 5.6 12 3z" /></svg>;
  const linkedinIcon = <svg viewBox="0 0 24 24" className="h-4 w-4 text-[#0a66c2]" fill="currentColor"><path d="M20.4 20.4h-3.6v-5.6c0-1.3 0-3-1.8-3s-2.1 1.4-2.1 2.9v5.7H9.3V9h3.4v1.6h.1c.5-.9 1.6-1.8 3.4-1.8 3.6 0 4.3 2.4 4.3 5.5v6.1zM5.3 7.4a2.1 2.1 0 1 1 0-4.2 2.1 2.1 0 0 1 0 4.2zM7.1 20.4H3.5V9h3.6v11.4zM22.2 0H1.8C.8 0 0 .8 0 1.7v20.6c0 .9.8 1.7 1.8 1.7h20.4c1 0 1.8-.8 1.8-1.7V1.7C24 .8 23.2 0 22.2 0z" /></svg>;
  const linkIcon = <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></svg>;
  const fileIcon = <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" /></svg>;
  const penIcon = <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></svg>;

  const fileRows = attached.filter((a) => a.type !== "link");
  const sourcesForm = (
    <form onSubmit={(e) => { e.preventDefault(); fillFromBox(); }} className="space-y-4">
      {sourceRow("website", "Website", webIn, setWebIn, "yourcompany.com", globeIcon)}
      {sourceRow("linkedin", "LinkedIn company page", liIn, setLiIn, "linkedin.com/company/your-company", linkedinIcon)}
      {sourceRow("other", "Any other page", otherIn, setOtherIn, "A product page, blog post, Crunchbase or G2 page", linkIcon)}
      <div>
        <span className="flex items-center gap-2 text-sm font-medium">{fileIcon}Pitch deck or document</span>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          {fileRows.map((f) => (
            <span key={`${f.name}-${f.size}`} className={`inline-flex h-8 max-w-[280px] items-center gap-1 rounded-lg border px-2.5 text-sm ${f.unreadable ? "border-[#f3c1bc] text-[#b42318]" : "border-[#d9d9d6] dark:border-[#3a3a38]"}`} title={f.unreadable ? "Couldn't read this" : f.name}>
              <span className="truncate">{f.name}</span>
              {f.unreadable && <span className="shrink-0 text-xs">· couldn&apos;t read</span>}
              <button type="button" aria-label={`Remove ${f.name}`} onClick={() => removeFile(f)} className="rounded px-0.5 hover:text-red-600">×</button>
            </span>
          ))}
          <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex h-8 items-center rounded-lg border border-dashed border-[#d9d9d6] px-3 text-sm font-medium hover:border-[#0a7a44] dark:border-[#3a3a38]">
            {fileRows.length ? "+ Add another" : "Upload PDF, PowerPoint or Word"}
          </button>
          <input ref={fileRef} type="file" accept={ACCEPT} multiple className="hidden" onChange={(e) => { const list = e.target.files ? Array.from(e.target.files) : []; e.target.value = ""; if (list.length) addFiles(list); }} />
        </div>
      </div>
      <label className="block">
        <span className="flex items-center gap-2 text-sm font-medium">{penIcon}A few lines</span>
        <textarea
          ref={aboutRef}
          value={text} onChange={(e) => setText(e.target.value)} rows={3}
          placeholder="What you sell, who buys it, where they are"
          className="mt-1.5 w-full rounded-lg border border-[#d9d9d6] bg-white px-3 py-2 text-sm outline-none placeholder:text-[#8a8984] focus:border-[#0a7a44] focus:ring-2 focus:ring-[#0a7a44]/20 dark:border-[#3a3a38] dark:bg-[#1a1a19]"
        />
      </label>
      {srcState.used.hubspot && hubspotConnected && <p className="text-sm">✓ Your HubSpot customers are used too.</p>}
      <button
        type="submit" disabled={busyAny}
        className={`w-full rounded-lg px-4 py-2.5 text-sm font-medium text-white ${CLAY_BLUE} disabled:cursor-not-allowed disabled:opacity-50`}
      >
        {busyAny ? "Reading…" : "Fill in for me"}
      </button>
    </form>
  );

  // ---- Reading ----
  if (phase === "learning") {
    const what = site.trim() ? domainOf(site) || "your website" : "what you gave us";
    return (
      <div className="mx-auto max-w-[460px] pt-6">
        <div className="rounded-xl border border-[#e5e5e2] bg-white px-6 py-7 text-center dark:border-[#2c2c2a] dark:bg-[#1a1a19]">
          <h1 className="text-[22px] font-semibold tracking-tight">Reading {what}…</h1>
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
                <span className={i <= stepIdx ? "font-medium" : ""}>{step === "Reading" ? `Reading ${what}` : step}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  }

  const showHubspotOffer = hubspotAvailable && !srcState.used.hubspot && !srcState.dismissed.hubspot;
  const showCompanyOffer = !!companyAvailable && srcState.used.companyJobId !== companyAvailable.jobId && !srcState.dismissed.company;

  // ---- Filled state: the Knowledge Hub ----
  if (phase === "filled") {
    return (
      <div className="mx-auto max-w-[1080px] pt-6">
        <div className="grid gap-6 lg:grid-cols-[180px_minmax(0,1fr)]">
          <nav aria-label="Sections" className="hidden lg:block">
            <ul className="space-y-2 text-sm">
              {sections.map((s) => (
                <li key={s.id}><a href={`#section-${s.id}`} className="hover:underline">{sectionLabel(s.title)}</a></li>
              ))}
            </ul>
          </nav>
          <div className="max-w-[760px]">
            <div className="flex items-center justify-between gap-3">
              <h1 className="text-[22px] font-semibold tracking-tight">Knowledge Hub</h1>
              <button
                type="button" onClick={() => setAdding((v) => !v)} disabled={customCount >= 3 && !adding}
                title={customCount >= 3 ? "Up to 3 of your own sections" : undefined}
                className="shrink-0 rounded-lg border border-[#d9d9d6] px-3 py-1.5 text-sm font-medium hover:border-[#0a7a44] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#3a3a38]"
              >
                + Add section
              </button>
            </div>
            <details open={sourcesOpen} onToggle={(e) => setSourcesOpen((e.target as HTMLDetailsElement).open)} className="mt-4 rounded-xl border border-[#e5e5e2] bg-white dark:border-[#2c2c2a] dark:bg-[#1a1a19]">
              <summary className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 text-sm">
                <span className="font-semibold">Filled in from</span>
                <span className="flex min-w-0 flex-1 flex-wrap gap-1.5">
                  {([site.trim() && domainOf(site), ...attached.map((f) => f.name), text.trim() && "Your notes", srcState.used.hubspot && hubspotConnected && "HubSpot"].filter(Boolean) as string[]).map((label) => (
                    <span key={label} className="max-w-[220px] truncate rounded-full border border-[#d9d9d6] px-2.5 py-0.5 text-xs font-medium dark:border-[#3a3a38]">{label}</span>
                  ))}
                </span>
                <span className="shrink-0 font-medium text-[#0a7a44] underline">{sourcesOpen ? "Close" : "Add or change"}</span>
              </summary>
              <div className="border-t border-[#f0f0ed] px-4 py-4 dark:border-[#2c2c2a]">{sourcesForm}</div>
            </details>
            <div className="mt-2 flex justify-end">
              <button type="button" onClick={() => setChatOpen(true)} className="text-sm font-medium underline">Ask for a change</button>
            </div>
            {showHubspotOffer && offerCard("hubspot", "Use your HubSpot customers?", "Pick what to update.")}
            {showCompanyOffer && companyAvailable && offerCard("company", `We found more about ${companyAvailable.domain}`, "Pick what to update.")}
            {adding && (
              <div className="mt-4 rounded-xl border border-[#e5e5e2] bg-white p-4 dark:border-[#2c2c2a] dark:bg-[#1a1a19]">
                <label className="block">
                  <span className="text-sm font-medium">Title</span>
                  <input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="e.g. Pricing" className={`${inputCls} mt-1.5 max-w-none`} />
                </label>
                <label className="mt-3 block">
                  <span className="text-sm font-medium">Text</span>
                  <textarea value={newBody} onChange={(e) => setNewBody(e.target.value)} rows={4} className="mt-1.5 w-full rounded-lg border border-[#d9d9d6] bg-white px-3 py-2 text-sm outline-none focus:border-[#0a7a44] focus:ring-2 focus:ring-[#0a7a44]/20 dark:border-[#3a3a38] dark:bg-[#1a1a19]" />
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
                return (
                <section key={s.id} id={`section-${s.id}`} className="rounded-xl border border-[#e5e5e2] bg-white px-5 py-4 dark:border-[#2c2c2a] dark:bg-[#1a1a19]">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-base font-semibold">{sectionLabel(s.title)}</h2>
                    <div className="relative flex shrink-0 items-center gap-1" data-hub-section-menu>
                      <button
                        type="button" aria-label={`More for ${sectionLabel(s.title)}`}
                        onClick={(e) => { e.stopPropagation(); setOpenMenu(openMenu === s.id ? null : s.id); }}
                        className="rounded px-2 py-1 text-[#73726c] hover:bg-[#f5f5f2] hover:text-black dark:hover:bg-[#2c2c2a] dark:hover:text-white"
                      >⋯</button>
                      <button
                        type="button" onClick={() => { setEditing(s); setEditBody(s.body); }}
                        className="rounded-lg border border-[#d9d9d6] px-3 py-1 text-sm font-medium hover:border-[#0a7a44] dark:border-[#3a3a38]"
                      >Edit</button>
                      {openMenu === s.id && (
                        <div className="absolute right-0 top-9 z-10 min-w-[180px] rounded-lg border border-[#e5e5e2] bg-white py-1 shadow-lg dark:border-[#2c2c2a] dark:bg-[#1a1a19]" onClick={(e) => e.stopPropagation()}>
                          <button type="button" className="block w-full px-3 py-2 text-left text-sm hover:bg-[#f5f5f2] dark:hover:bg-[#2c2c2a]" onClick={() => { setOpenMenu(null); setConfirmDelete(null); setEditing(s); setEditBody(s.body); }}>Edit</button>
                          <button type="button" className="block w-full px-3 py-2 text-left text-sm hover:bg-[#f5f5f2] dark:hover:bg-[#2c2c2a]" onClick={() => { setOpenMenu(null); setConfirmDelete(null); openSubModal("add", s); }}>Add a part</button>
                          {s.custom ? (
                            <button type="button" className="block w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-[#f5f5f2] dark:hover:bg-[#2c2c2a]" onClick={() => { if (confirmDelete === s.id) { setOpenMenu(null); setConfirmDelete(null); deleteSection(s.id); } else { setConfirmDelete(s.id); } }}>
                              {confirmDelete === s.id ? "Click again to delete" : "Delete"}
                            </button>
                          ) : (
                            <button type="button" className="block w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-[#f5f5f2] dark:hover:bg-[#2c2c2a]" onClick={() => { if (confirmDelete === s.id) { setOpenMenu(null); setConfirmDelete(null); clearSection(s.id); } else { setConfirmDelete(s.id); } }}>
                              {confirmDelete === s.id ? "Click again to clear" : "Clear"}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  {filter === "all" && (s.body ? (
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed">{s.body}</p>
                  ) : (
                    <p className="mt-2 text-sm italic">Nothing here yet. Paste a link above to fill it.</p>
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
                        className={`rounded-full border px-2.5 py-1 text-xs font-medium ${filter === "all" ? "border-[#0a7a44] bg-[#eef4ea] text-[#0a7a44] dark:bg-[#1d2b1d]" : "border-[#d9d9d6] hover:border-[#0a7a44] dark:border-[#3a3a38]"}`}
                      >All</button>
                      {subs.map((sub) => (
                        <button
                          key={sub.id} type="button" onClick={() => setSubFilter((prev) => ({ ...prev, [s.id]: sub.id }))}
                          className={`rounded-full border px-2.5 py-1 text-xs font-medium ${filter === sub.id ? "border-[#0a7a44] bg-[#eef4ea] text-[#0a7a44] dark:bg-[#1d2b1d]" : "border-[#d9d9d6] hover:border-[#0a7a44] dark:border-[#3a3a38]"}`}
                        >{sub.title}</button>
                      ))}
                      <button
                        type="button" onClick={() => openSubModal("add", s)} disabled={subs.length >= MAX_SUBSECTIONS}
                        title={subs.length >= MAX_SUBSECTIONS ? `Up to ${MAX_SUBSECTIONS}` : undefined}
                        className="rounded-full border border-dashed border-[#d9d9d6] px-2.5 py-1 text-xs font-medium hover:border-[#0a7a44] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#3a3a38]"
                      >+ Add</button>
                    </div>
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
                                <button type="button" className="block w-full px-3 py-2 text-left text-sm hover:bg-[#f5f5f2] dark:hover:bg-[#2c2c2a]" onClick={() => { setOpenMenu(null); setConfirmDelete(null); openSubModal("edit", s, sub); }}>Edit</button>
                                <button type="button" className="block w-full px-3 py-2 text-left text-sm hover:bg-[#f5f5f2] dark:hover:bg-[#2c2c2a]" onClick={() => { setOpenMenu(null); setConfirmDelete(null); openSubModal("rename", s, sub); }}>Rename</button>
                                <button type="button" className="block w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-[#f5f5f2] dark:hover:bg-[#2c2c2a]" onClick={() => { if (confirmDelete === subKey) { setOpenMenu(null); setConfirmDelete(null); deleteSubsection(s, sub); } else { setConfirmDelete(subKey); } }}>
                                  {confirmDelete === subKey ? "Click again to delete" : "Delete"}
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                        <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed">{sub.body}</p>
                      </div>
                    );
                  })}
                </section>
                );
              })}
            </div>
            {fieldSave !== "idle" && (
              <p className={`mt-2 text-xs ${fieldSave === "error" ? "text-red-600" : ""}`} role="status">
                {fieldSave === "saving" ? "Saving…" : fieldSave === "saved" ? "Saved" : `Couldn't save: ${fieldError ?? "try again."}`}
              </p>
            )}
            <div className="mt-8 border-t border-[#f0f0ed] pt-3 dark:border-[#2c2c2a]">
              <button
                type="button" onClick={() => { if (confirmStartOver) clearSource("all"); else setConfirmStartOver(true); }} disabled={clearing === "all"}
                className="text-sm font-medium text-red-600 underline disabled:opacity-50"
              >
                {clearing === "all" ? "Clearing…" : confirmStartOver ? "Click again to clear everything" : "Start over"}
              </button>
            </div>
          </div>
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
            <div className="flex h-full w-full max-w-[420px] flex-col bg-white shadow-xl dark:bg-[#1a1a19]" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Ask for a change">
              <div className="flex items-center justify-between border-b border-[#e5e5e2] px-5 py-4 dark:border-[#2c2c2a]">
                <h2 className="text-base font-semibold">Ask for a change</h2>
                <button type="button" aria-label="Close chat" onClick={() => setChatOpen(false)} className="rounded px-2 py-1 text-[#73726c] hover:text-black dark:hover:text-white">×</button>
              </div>
              {chatConfigured === false ? (
                <div className="flex-1 px-5 py-6">
                  <p className="rounded-lg bg-[#fdf6e3] px-4 py-3 text-sm text-[#7a5b00] dark:bg-[#2e2410] dark:text-[#e8c96a]">
                    Chat isn&apos;t ready yet. You can still edit any section yourself.
                  </p>
                </div>
              ) : (
                <>
                  <div ref={chatScrollRef} className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
                    {chatMessages.length === 0 && proposals.length === 0 && (
                      <p className="text-sm">
                        Tell me what to change. For example: &ldquo;focus on engineering firms in the North West&rdquo;. You can attach a deck too.
                      </p>
                    )}
                    {chatMessages.map((m, i) => (
                      <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
                        <div className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${m.role === "user" ? "bg-[#0a7a44] text-white" : m.error ? "border border-[#e5b4b0] bg-[#fdf1f0] text-[#8c2b26] dark:border-[#5a2d2a] dark:bg-[#2a1716] dark:text-[#e5a49f]" : "bg-[#f5f5f2] dark:bg-[#2c2c2a]"}`}>
                          {m.text}
                        </div>
                      </div>
                    ))}
                    {chatBusy && <p className="text-sm">Thinking…</p>}
                    {proposals.map((p) => (
                      <div key={p.id} className="rounded-xl border border-[#bcd8c3] bg-[#f2f8f1] px-4 py-3 dark:border-[#2c4a34] dark:bg-[#16241a]">
                        <p className="text-xs font-semibold uppercase tracking-wide text-[#0a7a44]">
                          {p.action === "replace_section" ? `New text for ${sectionLabel(p.sectionTitle)}` : p.action === "add_subsection" ? `Add to ${sectionLabel(p.sectionTitle)}: ${p.title ?? ""}` : `New text for ${p.subsectionTitle ?? ""}`}
                        </p>
                        <p className="mt-2 max-h-40 overflow-y-auto whitespace-pre-line text-sm leading-relaxed">{p.body}</p>
                        {p.status === "pending" ? (
                          <div className="mt-3 flex gap-2">
                            <button type="button" onClick={() => applyProposal(p)} className={`rounded-lg px-3 py-1.5 text-sm font-medium text-white ${CLAY_BLUE}`}>Keep</button>
                            <button type="button" onClick={() => discardProposal(p)} className="rounded-lg border border-[#d9d9d6] px-3 py-1.5 text-sm font-medium dark:border-[#3a3a38]">Skip</button>
                          </div>
                        ) : (
                          <p className="mt-3 text-xs font-medium">{p.status === "applied" ? "Saved ✓" : "Skipped"}</p>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="border-t border-[#e5e5e2] px-5 py-4 dark:border-[#2c2c2a]">
                    {(chatAttachment || chatAttachFailed) && (
                      <div className="mb-2 flex items-center gap-2 text-xs">
                        <span className="min-w-0 flex-1 truncate rounded-lg bg-[#f5f5f2] px-2.5 py-1.5 dark:bg-[#2c2c2a]">
                          {chatAttachment ? `📎 ${chatAttachment.name}` : `📎 ${chatAttachFailed}: couldn't read this`}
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
                        placeholder="What should change?"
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

  // ---- Empty state: one box, paste and go ----
  // Skip is a real choice: it is recorded, so this screen never
  // re-imposes itself.
  return (
    <div className="mx-auto max-w-[520px] pt-6">
      <div className="rounded-xl border border-[#e5e5e2] bg-white px-6 py-7 dark:border-[#2c2c2a] dark:bg-[#1a1a19]">
        <h1 className="text-center text-[22px] font-semibold tracking-tight">Tell BeeBlast about your business</h1>
        <div className="mt-6">
          {sourcesForm}
          {firstRun ? (
            <button type="button" onClick={skipFirstRun} className="mt-3 w-full text-center text-sm font-medium underline">
              Skip for now
            </button>
          ) : (
            <a href="/app" className="mt-3 block text-center text-sm font-medium underline">Skip for now</a>
          )}
        </div>
      </div>
      {editing && (
        <EditModal section={editing} body={editBody} setBody={setEditBody} onCancel={() => setEditing(null)} onSave={saveEdit} />
      )}
    </div>
  );
}
