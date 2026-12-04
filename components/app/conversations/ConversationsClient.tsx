"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CountTiles, Pill, btn, btnGreen, th, td, fmtDuration, type Tone } from "../kit";
import { When } from "../meetings/ui";
import { useToasts } from "../Toasts";

type Row = {
  id: string; source: string; title: string; personName: string; companyName: string;
  occurredAt: string; durationSec: number; status: string; sent: boolean; takeaway: string; hit: string;
};
type Counts = { all: number; call: number; meeting: number; upload: number; check: number };
type TileKey = "all" | "call" | "meeting" | "upload" | "check";

export const SOURCE_ICON: Record<string, string> = { call: "☎", meeting: "▣", upload: "⤒" };
export const SOURCE_NAME: Record<string, string> = { call: "Call", meeting: "Meeting", upload: "Upload" };

export function statusPill(status: string, sent: boolean): { label: string; tone: Tone } {
  if (status === "failed") return { label: "Couldn't finish", tone: "red" };
  if (status === "cleaning") return { label: "Working on it", tone: "blue" };
  if (status === "saved") return { label: "Recording saved", tone: "grey" };
  return sent ? { label: "Sent to table", tone: "green" } : { label: "Check notes", tone: "amber" };
}

export function SourceLabel({ source }: { source: string }) {
  return (
    <span className="inline-flex h-6 items-center gap-1.5 rounded-md bg-[#f0efeb] px-2 text-xs font-medium text-[#2e2d29] dark:bg-[#2a2a28] dark:text-[#e6e5e0]">
      <span aria-hidden className="text-[11px]">{SOURCE_ICON[source] ?? "•"}</span>
      {SOURCE_NAME[source] ?? source}
    </span>
  );
}

// Soft initials circle, one muted colour per name.
const AVATAR = ["#e9f0fa", "#eaf3ec", "#fbf1df", "#f1ecf8", "#fbebe9", "#f0efeb"];
export function Avatar({ name }: { name: string }) {
  const parts = (name || "?").trim().split(/\s+/);
  const ini = ((parts[0]?.[0] ?? "?") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return (
    <span aria-hidden className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-[#2e2d29]" style={{ background: AVATAR[h % AVATAR.length] }}>{ini}</span>
  );
}

export type UploadPrefill = { personName: string; companyName: string; tableId: string; rowId: string };

export function UploadModal({ prefill, onClose, onDone }: { prefill: UploadPrefill | null; onClose: () => void; onDone: (id: string) => void }) {
  const { push } = useToasts();
  const [file, setFile] = useState<File | null>(null);
  const [paste, setPaste] = useState("");
  const [person, setPerson] = useState(prefill?.personName ?? "");
  const [company, setCompany] = useState(prefill?.companyName ?? "");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const ref = useRef<HTMLInputElement>(null);

  async function save() {
    if (!file && !paste.trim()) { push("Add a recording", "Drop a file or paste a transcript."); return; }
    setBusy(true);
    try {
      const fd = new FormData();
      if (file) fd.append("file", file);
      if (paste.trim()) fd.append("transcript", paste.trim());
      fd.append("personName", person);
      fd.append("companyName", company);
      if (prefill?.tableId) fd.append("tableId", prefill.tableId);
      if (prefill?.rowId) fd.append("rowId", prefill.rowId);
      const res = await fetch("/api/conversations", { method: "POST", body: fd });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || "Upload failed");
      // Steps 2 and 3 run in the background of this page; the list shows progress.
      fetch(`/api/conversations/${j.id}/process`, { method: "POST" }).catch(() => {});
      onDone(j.id);
    } catch (e) {
      push("Couldn't save it", e instanceof Error ? e.message : "Try again.");
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="w-full max-w-[520px] rounded-xl bg-white p-6 shadow-xl dark:bg-[#1a1a19]" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Upload a recording">
        <h2 className="text-lg font-semibold">Upload a recording</h2>
        <div
          role="button" tabIndex={0}
          onClick={() => ref.current?.click()}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") ref.current?.click(); }}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files?.[0]; if (f) setFile(f); }}
          className={`mt-4 cursor-pointer rounded-xl border-2 border-dashed px-4 py-7 text-center ${dragging ? "border-[#0a7a44] bg-[#eef4ea]" : "border-line hover:border-[#0a7a44] dark:border-[#3a3a38]"}`}
        >
          <div className="text-sm font-semibold">{file ? file.name : "Drop a recording here"}</div>
          <div className="mt-1 text-xs">{file ? `${(file.size / 1024 / 1024).toFixed(1)} MB` : "MP3, M4A, WAV, MP4, or a transcript file (TXT, VTT)"}</div>
          <input ref={ref} type="file" accept="audio/*,video/mp4,.mp3,.m4a,.wav,.mp4,.webm,.ogg,.txt,.vtt,.srt" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) setFile(f); e.target.value = ""; }} />
        </div>
        <label className="mt-4 block">
          <span className="text-sm font-medium">Or paste a transcript</span>
          <textarea value={paste} onChange={(e) => setPaste(e.target.value)} rows={3} placeholder={"Sam: Hi Owen, it's Sam from BeeBlast.\nOwen: Hi Sam."} className="mt-1.5 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus:border-ink/40 dark:border-[#3a3a38] dark:bg-[#1f1f1e]" />
        </label>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <label className="block"><span className="text-sm font-medium">Person</span><input value={person} onChange={(e) => setPerson(e.target.value)} className="mt-1.5 h-9 w-full rounded-lg border border-line bg-white px-3 text-sm dark:border-[#3a3a38] dark:bg-[#1f1f1e]" /></label>
          <label className="block"><span className="text-sm font-medium">Company</span><input value={company} onChange={(e) => setCompany(e.target.value)} className="mt-1.5 h-9 w-full rounded-lg border border-line bg-white px-3 text-sm dark:border-[#3a3a38] dark:bg-[#1f1f1e]" /></label>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className={btn}>Cancel</button>
          <button type="button" onClick={save} disabled={busy} className={btnGreen}>{busy ? "Saving…" : "Save and write notes"}</button>
        </div>
      </div>
    </div>
  );
}

export default function ConversationsClient({ initialPerson, upload }: { initialPerson: string; upload: UploadPrefill | null }) {
  const router = useRouter();
  const [tile, setTile] = useState<TileKey>("all");
  const [q, setQ] = useState("");
  const [person, setPerson] = useState(initialPerson);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [counts, setCounts] = useState<Counts>({ all: 0, call: 0, meeting: 0, upload: 0, check: 0 });
  const [showUpload, setShowUpload] = useState(!!upload);

  const load = useCallback(async () => {
    const sp = new URLSearchParams({ source: tile });
    if (q.trim()) sp.set("q", q.trim());
    if (person) sp.set("person", person);
    const j = await fetch(`/api/conversations?${sp}`).then((r) => r.json()).catch(() => null);
    if (j?.conversations) { setRows(j.conversations); setCounts(j.counts); }
  }, [tile, q, person]);

  useEffect(() => {
    const t = setTimeout(load, q ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  // Keep the list live while anything is still being worked on.
  useEffect(() => {
    if (!rows?.some((r) => r.status === "saved" || r.status === "cleaning")) return;
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [rows, load]);

  return (
    <div className="mx-auto max-w-[1180px] space-y-4 px-6 pt-6 pb-12">
      <div className="flex items-center gap-3">
        <h1 className="text-[22px] font-semibold tracking-tight">Conversations</h1>
        <span className="flex-1" />
        <Link href="/app/conversations/settings" className={btn}>Recording settings</Link>
        <button type="button" onClick={() => setShowUpload(true)} className={btn}>⤒ Upload a recording</button>
        <Link href="/app/calls" className={btnGreen}>☎ Start a call</Link>
      </div>
      <CountTiles<TileKey>
        value={tile}
        onChange={setTile}
        items={[
          { key: "all", label: "All", count: counts.all },
          { key: "call", label: "Calls", count: counts.call },
          { key: "meeting", label: "Meetings", count: counts.meeting },
          { key: "upload", label: "Uploads", count: counts.upload },
          { key: "check", label: "Check notes", count: counts.check, tone: "red" },
        ]}
      />
      <div className="flex flex-wrap items-center gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder='Search what was said, e.g. "uses an agency"' className="h-9 w-full max-w-[420px] rounded-lg border border-line bg-white px-3 text-sm outline-none focus:border-ink/40 dark:border-[#3a3a38] dark:bg-[#1f1f1e]" />
        {person && (
          <button type="button" onClick={() => setPerson("")} className={btn}>Only {person} ×</button>
        )}
      </div>
      <div className="overflow-x-auto rounded-xl border border-line bg-white dark:border-[#2c2c2a] dark:bg-transparent">
        <table className="w-full border-collapse">
          <thead>
            <tr><th className={th}>Person</th><th className={th}>Company</th><th className={th}>Came from</th><th className={th}>When</th><th className={th}>Length</th><th className={th}>{q ? "Where it was said" : "Main takeaway"}</th><th className={th}>Status</th></tr>
          </thead>
          <tbody>
            {rows === null ? (
              <tr><td colSpan={7} className={`${td} text-center`}>Loading…</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={7} className="px-3 py-10 text-center text-sm">
                {q ? "Nothing matches that search." : "No conversations yet. Upload a recording, or make a call from Calls."}
              </td></tr>
            ) : rows.map((r) => {
              const st = statusPill(r.status, r.sent);
              return (
                <tr key={r.id} onClick={() => router.push(`/app/conversations/${r.id}`)} className="cursor-pointer hover:bg-[#faf9f7] dark:hover:bg-[#1f1f1e]">
                  <td className={`${td} font-semibold`}><span className="flex items-center gap-2.5"><Avatar name={r.personName || "Unknown"} />{r.personName || "Unknown"}</span></td>
                  <td className={td}>{r.companyName}</td>
                  <td className={td}><SourceLabel source={r.source} /></td>
                  <td className={td}><When iso={r.occurredAt} /></td>
                  <td className={td}>{fmtDuration(r.durationSec)}</td>
                  <td className={`${td} max-w-[320px] truncate`} title={q ? r.hit : r.takeaway}>{q ? r.hit : r.takeaway}</td>
                  <td className={td}><Pill tone={st.tone}>{st.label}</Pill></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {showUpload && (
        <UploadModal prefill={upload} onClose={() => setShowUpload(false)} onDone={(id) => router.push(`/app/conversations/${id}`)} />
      )}
    </div>
  );
}
