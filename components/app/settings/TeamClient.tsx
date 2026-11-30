"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AvatarTile, CLAY_BLUE, inputCls, Modal, SelectChip } from "./controls";
import { useToasts } from "../Toasts";
import { extractEmails, initialsOf, MEMBER_ROLES, type TeamMember } from "@/lib/settings-shared";

const ROLE_FILTERS = ["All", "Sales Rep", "Editor", "Admin"];
const STATUS_FILTERS = ["All", "Active", "Pending"];

export default function TeamClient({ members: initial, myRole }: { members: TeamMember[]; myRole: string }) {
  const router = useRouter();
  const { push } = useToasts();
  const isAdmin = myRole === "Admin";
  const [members, setMembers] = useState(initial);
  const [roleFilter, setRoleFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [nameSort, setNameSort] = useState<"asc" | "desc">("asc");
  const [docsOpen, setDocsOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [accessFor, setAccessFor] = useState<TeamMember | null>(null);
  const [removeFor, setRemoveFor] = useState<TeamMember | null>(null);
  const [removing, setRemoving] = useState(false);
  const docsRef = useRef<HTMLDivElement>(null);

  useEffect(() => setMembers(initial), [initial]);
  useEffect(() => {
    function onDoc(e: MouseEvent) { if (docsRef.current && !docsRef.current.contains(e.target as Node)) setDocsOpen(false); }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const filtered = useMemo(() => members.filter((m) => {
    if (roleFilter !== "All" && m.role !== roleFilter) return false;
    if (statusFilter !== "All" && m.status !== statusFilter) return false;
    const q = query.trim().toLowerCase();
    if (q && !`${m.name} ${m.email}`.toLowerCase().includes(q)) return false;
    return true;
  }).sort((a, b) => {
    const cmp = (a.name || a.email).localeCompare(b.name || b.email);
    return nameSort === "asc" ? cmp : -cmp;
  }), [members, roleFilter, statusFilter, query, nameSort]);

  async function changeRole(m: TeamMember, role: string) {
    const res = await fetch("/api/settings/team", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: m.id, role }) });
    if (res.ok) { setMembers((prev) => prev.map((x) => (x.id === m.id ? { ...x, role } : x))); push("Role updated", `${m.email} is now ${role}.`); }
    else push("Could not change the role", "");
  }

  async function removeMember() {
    if (!removeFor) return;
    setRemoving(true);
    const res = await fetch("/api/settings/team", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: removeFor.id }) });
    const j = await res.json().catch(() => ({}));
    setRemoving(false);
    if (res.ok) {
      setMembers((prev) => prev.filter((x) => x.id !== removeFor.id));
      push(
        removeFor.status === "Pending" ? "Invite revoked" : "Member removed",
        `${removeFor.email} is no longer on the team.`,
      );
      setRemoveFor(null);
      router.refresh();
    } else push("Could not remove that member", j.error || "");
  }

  return (
    <div>
      <div className="flex items-start justify-between">
        <h1 className="text-[22px] font-semibold tracking-tight">Team</h1>
        <div ref={docsRef} className="relative">
          <button type="button" onClick={() => setDocsOpen((v) => !v)} className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium ring-1 ring-[#d4d4d0] hover:bg-[#f4f4f2] dark:ring-[#3a3a38] dark:hover:bg-[#1d1d1c]">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="M5 3h13a1 1 0 0 1 1 1v16l-3-2-2.5 2L11 18l-3 2V4a1 1 0 0 1 1-1" /><path d="M9 8h6M9 12h6" /></svg>
            Docs
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-[#73726c]" fill="none" stroke="currentColor" strokeWidth={2}><path d="m6 9 6 6 6-6" /></svg>
          </button>
          {docsOpen && (
            <div className="animate-pop absolute right-0 top-full z-40 mt-1.5 w-[200px] menu-panel">
              <a href="/docs" className="block rounded-lg px-2.5 py-2 text-sm hover:bg-[#f4f4f2] dark:hover:bg-[#2c2c2b]">Members and roles</a>
            </div>
          )}
        </div>
      </div>
      <p className="mt-1.5 text-sm text-[#73726c] dark:text-[#a3a29b]">Invite members to collaborate in your workspace.</p>

      <div className="mt-6 border-b border-[#e7e7e4] dark:border-[#2c2c2b]">
        <span className="inline-block border-b-2 border-[#0a7a44] pb-2.5 text-sm font-medium text-[#0a7a44]">Members {members.length}</span>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <SelectChip label="Role" value={roleFilter} options={ROLE_FILTERS} onChange={setRoleFilter} />
        <SelectChip label="Status" value={statusFilter} options={STATUS_FILTERS} onChange={setStatusFilter} />
        <div className="flex-1" />
        <div className="relative">
          <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a3a29b]" fill="none" stroke="currentColor" strokeWidth={2}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search members" className="w-[220px] rounded-lg border border-[#d9d9d6] bg-white py-1.5 pl-8 pr-3 text-[13px] outline-none placeholder:text-[#a3a29b] focus:border-[#0a7a44] focus:ring-2 focus:ring-[#0a7a44]/20 dark:border-[#3a3a38] dark:bg-[#1a1a19]" />
        </div>
        {isAdmin && (
          <a href="/api/settings/team/export" className="rounded-lg px-3 py-1.5 text-[13px] font-medium ring-1 ring-[#d4d4d0] hover:bg-[#f4f4f2] dark:ring-[#3a3a38] dark:hover:bg-[#1d1d1c]">Export CSV</a>
        )}
        {isAdmin && (
          <button type="button" onClick={() => setInviteOpen(true)} className={`rounded-lg px-3.5 py-1.5 text-[13px] font-medium text-white ${CLAY_BLUE}`}>Invite</button>
        )}
      </div>

      <div className="mt-4">
        <div className="grid grid-cols-[1fr_140px_40px] items-center gap-3 border-b border-[#e7e7e4] pb-2 text-[13px] text-[#73726c] dark:border-[#2c2c2b] dark:text-[#a3a29b]">
          <button type="button" onClick={() => setNameSort((s) => (s === "asc" ? "desc" : "asc"))} aria-label={`Sort by name, currently ${nameSort === "asc" ? "A to Z" : "Z to A"} - activate to reverse`} className="flex items-center gap-1 hover:text-[#16150f] dark:hover:text-white">Name
            <svg viewBox="0 0 24 24" className={`h-3.5 w-3.5 ${nameSort === "asc" ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth={2}><path d="M12 5v14M6 13l6 6 6-6" /></svg>
          </button>
          <span>Role</span>
          <span />
        </div>
        {filtered.map((m) => (
          <MemberRow key={m.id} member={m} isAdmin={isAdmin} onRole={changeRole} onAccess={() => setAccessFor(m)} onRemove={() => setRemoveFor(m)} />
        ))}
        {filtered.length === 0 && (
          <div className="py-10 text-center text-sm text-[#73726c] dark:text-[#a3a29b]">No members match your filters.</div>
        )}
      </div>

      {inviteOpen && <InviteDialog onClose={() => setInviteOpen(false)} onDone={() => { setInviteOpen(false); router.refresh(); }} />}
      {accessFor && <AccessPanel member={accessFor} onClose={() => setAccessFor(null)} />}
      {removeFor && (
        <Modal title={removeFor.status === "Pending" ? "Revoke invite" : "Remove member"} onClose={() => setRemoveFor(null)} width="max-w-[440px]">
          <p className="text-sm leading-relaxed text-[#4d4a41] dark:text-[#c9c8c2]">
            {removeFor.status === "Pending"
              ? <>Revoke the pending invite for <span className="font-medium text-[#16150f] dark:text-white">{removeFor.email}</span>? They will no longer be able to join this workspace with it.</>
              : <>Remove <span className="font-medium text-[#16150f] dark:text-white">{removeFor.email}</span> from this workspace? They will lose access right away.</>}
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" onClick={() => setRemoveFor(null)} className="rounded-lg px-4 py-2 text-sm font-medium ring-1 ring-[#d4d4d0] hover:bg-[#f4f4f2] dark:ring-[#3a3a38] dark:hover:bg-[#2c2c2b]">Cancel</button>
            <button
              type="button" onClick={removeMember} disabled={removing}
              className="rounded-lg bg-[#b3261e] px-4 py-2 text-sm font-medium text-white hover:bg-[#8c1d18] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {removing ? "Removing…" : removeFor.status === "Pending" ? "Revoke invite" : "Remove member"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function MemberRow({ member: m, isAdmin, onRole, onAccess, onRemove }: {
  member: TeamMember; isAdmin: boolean; onRole: (m: TeamMember, role: string) => void; onAccess: () => void; onRemove: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function onDoc(e: MouseEvent) { if (ref.current && !ref.current.contains(e.target as Node)) setMenuOpen(false); }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);
  const displayName = m.name || m.email;
  const editable = isAdmin && !m.isOwner;

  return (
    <div className="grid grid-cols-[1fr_140px_40px] items-center gap-3 border-b border-[#e7e7e4] py-3 dark:border-[#2c2c2b]">
      <div className="flex min-w-0 items-center gap-3">
        <AvatarTile dataUrl={m.avatarData} initials={initialsOf(displayName)} size={36} shape="circle" tone="teal" textSize={14} />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm font-medium">{displayName}</span>
            {m.isSelf && <span className="rounded-full bg-[#f0efe9] px-1.5 py-0.5 text-[11px] font-medium text-[#73726c] dark:bg-[#2c2c2b] dark:text-[#a3a29b]">(You)</span>}
            {m.status === "Pending" && <span className="rounded-full bg-[#fdf3e3] px-1.5 py-0.5 text-[11px] font-medium text-[#9a6a12] dark:bg-[#2e2410] dark:text-[#d9a94a]">Pending</span>}
          </div>
          {/* Email prints once (AUD-090): when there is no separate name
              the name line IS the email, so the sub-line is omitted. */}
          {m.name && m.name !== m.email && (
            <div className="truncate text-[13px] text-[#73726c] dark:text-[#a3a29b]">{m.email}</div>
          )}
        </div>
      </div>
      <div>
        {editable ? (
          <SelectChip label="" value={m.role} options={MEMBER_ROLES} onChange={(r) => onRole(m, r)} />
        ) : (
          <span className="flex items-center gap-1 text-sm text-[#73726c] dark:text-[#a3a29b]">{m.role}
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2}><path d="m6 9 6 6 6-6" /></svg>
          </span>
        )}
      </div>
      <div ref={ref} className="relative">
        <button type="button" onClick={() => setMenuOpen((v) => !v)} aria-label="Member actions" className="rounded-md px-1.5 py-1 text-[#73726c] hover:bg-[#f4f4f2] dark:hover:bg-[#2c2c2b]">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg>
        </button>
        {menuOpen && (
          <div className="animate-pop absolute right-0 top-full z-40 mt-1 w-[180px] menu-panel">
            <button type="button" onClick={() => { setMenuOpen(false); onAccess(); }} className="block w-full rounded-lg px-2.5 py-2 text-left text-sm hover:bg-[#f4f4f2] dark:hover:bg-[#2c2c2b]">View user access</button>
            {isAdmin && !m.isOwner && !m.isSelf && (
              <button
                type="button"
                onClick={() => { setMenuOpen(false); onRemove(); }}
                className="block w-full rounded-lg px-2.5 py-2 text-left text-sm font-medium text-[#b3261e] hover:bg-[#fdf0ef] dark:hover:bg-[#3a2321]"
              >
                {m.status === "Pending" ? "Revoke invite" : "Remove member"}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function AccessPanel({ member: m, onClose }: { member: TeamMember; onClose: () => void }) {
  const displayName = m.name || m.email;
  return (
    <div className="fixed inset-0 z-[70]" onClick={onClose}>
      <div className="absolute right-0 top-0 flex h-full w-[380px] max-w-[92vw] flex-col bg-white shadow-2xl dark:bg-[#1d1d1c]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-[#e7e7e4] px-5 py-4 dark:border-[#2c2c2b]">
          <div className="text-[15px] font-semibold">Member access info</div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-md p-1 text-[#73726c] hover:bg-[#f4f4f2] dark:hover:bg-[#2c2c2b]">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2}><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </div>
        <div className="px-5 py-5">
          <div className="flex items-center gap-3">
            <AvatarTile dataUrl={m.avatarData} initials={initialsOf(displayName)} size={40} shape="circle" tone="teal" textSize={15} />
            <div>
              <div className="text-sm font-medium">{displayName}</div>
              {m.name && m.name !== m.email && (
                <div className="text-[13px] text-[#73726c] dark:text-[#a3a29b]">{m.email}</div>
              )}
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-[#4d4a41] dark:text-[#c9c8c2]">
            {m.role === "Admin"
              ? "As an admin, this member can grant themself access to anything in the workspace."
              : `This member has the ${m.role} role in this workspace.`}
          </p>
          <div className="mt-6 border-b border-[#e7e7e4] dark:border-[#2c2c2b]">
            <span className="inline-block border-b-2 border-[#0a7a44] pb-2 text-sm font-medium text-[#0a7a44]">Connections</span>
          </div>
          <p className="mt-5 text-sm text-[#73726c] dark:text-[#a3a29b]">This user doesn&apos;t have access to any connections.</p>
        </div>
      </div>
    </div>
  );
}

function InviteDialog({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const { push } = useToasts();
  const [tab, setTab] = useState<"manual" | "csv">("manual");
  const [draft, setDraft] = useState("");
  const [invites, setInvites] = useState<{ email: string; role: string }[]>([]);
  const [sending, setSending] = useState(false);
  const [csvMsg, setCsvMsg] = useState("");
  const [stagedCsv, setStagedCsv] = useState<{ text: string; emails: string[] } | null>(null);
  const [csvSending, setCsvSending] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function commitDraft() {
    const emails = extractEmails(draft);
    if (emails.length === 0) return;
    setInvites((prev) => {
      const seen = new Set(prev.map((i) => i.email));
      const next = [...prev];
      for (const email of emails) if (!seen.has(email) && next.length < 15) next.push({ email, role: "Admin" });
      return next;
    });
    setDraft("");
  }

  async function send() {
    commitDraft();
    const list = invites.length > 0 ? invites : extractEmails(draft).map((email) => ({ email, role: "Admin" }));
    if (list.length === 0) return;
    setSending(true);
    const res = await fetch("/api/settings/team", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ invites: list }) });
    const j = await res.json().catch(() => ({}));
    setSending(false);
    if (res.ok) {
      push("Invites added", `${j.added} member${j.added === 1 ? "" : "s"} added as Pending${j.skipped?.length ? `, ${j.skipped.length} skipped (already on the team)` : ""}.`);
      onDone();
    } else push("Invites failed", j.error || "");
  }

  // AUD-195: Clay stages the CSV first (Cancel + "Send invites", grey until a
  // file is added — team-invite-dialog-csv.jpg) instead of inviting on select.
  async function onCsvFile(file: File | undefined) {
    if (!file) return;
    if (file.size > 1024 * 1024) { setCsvMsg("That file is over 1 MB."); setStagedCsv(null); return; }
    const text = await file.text();
    const emails = extractEmails(text);
    setStagedCsv({ text, emails });
    setCsvMsg(emails.length === 0
      ? "No email addresses found in that file."
      : `${emails.length} email${emails.length === 1 ? "" : "s"} ready to invite.`);
  }

  async function sendCsv() {
    if (!stagedCsv || stagedCsv.emails.length === 0) return;
    setCsvSending(true);
    const res = await fetch("/api/settings/team", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ csvText: stagedCsv.text }) });
    const j = await res.json().catch(() => ({}));
    setCsvSending(false);
    if (res.ok) {
      push("Invites added", `${j.added} member${j.added === 1 ? "" : "s"} added as Pending${j.skipped?.length ? `, ${j.skipped.length} skipped (already on the team)` : ""}.`);
      onDone();
    } else setCsvMsg(j.error || "Could not read that file.");
  }

  return (
    <Modal title="Invite members" onClose={onClose}>
      <div className="flex items-center justify-between">
        <div className="flex rounded-lg bg-[#f4f4f2] p-0.5 dark:bg-[#2c2c2b]">
          {(["manual", "csv"] as const).map((t) => (
            <button key={t} type="button" onClick={() => setTab(t)} className={`rounded-md px-3 py-1.5 text-[13px] font-medium ${tab === t ? "bg-white shadow-sm dark:bg-[#1d1d1c]" : "text-[#73726c] dark:text-[#a3a29b]"}`}>
              {t === "manual" ? "Add manually" : "Upload CSV"}
            </button>
          ))}
        </div>
        <a href="/docs" className="flex items-center gap-1 text-[13px] font-medium text-[#0a7a44] hover:underline">
          Set up SCIM
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2}><path d="M7 17 17 7M9 7h8v8" /></svg>
        </a>
      </div>

      {tab === "manual" && (
        <div className="mt-5">
          <p className="text-sm text-[#4d4a41] dark:text-[#c9c8c2]">
            Type an email or paste a list, then press{" "}
            <kbd className="rounded border border-[#d9d9d6] bg-[#f7f7f5] px-1.5 py-0.5 font-sans text-[12px] dark:border-[#3a3a38] dark:bg-[#2c2c2b]">Enter</kbd>
          </p>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-sm font-medium">Emails to invite</span>
            <span className="text-[13px] text-[#73726c] dark:text-[#a3a29b]">Up to 15 invites at a time.</span>
          </div>
          <input
            value={draft} onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); commitDraft(); } }}
            onBlur={commitDraft}
            placeholder="name@workspace.com"
            className={`${inputCls} mt-2 max-w-none`}
          />
          {invites.length === 0 ? (
            <div className="mt-4 rounded-xl bg-[#f7f7f5] px-4 py-6 text-center text-sm text-[#73726c] dark:bg-[#222221] dark:text-[#a3a29b]">Add an email above to get started.</div>
          ) : (
            <div className="mt-4 space-y-2">
              {invites.map((inv, i) => (
                <div key={inv.email} className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate rounded-lg bg-[#f7f7f5] px-3 py-2 text-sm dark:bg-[#222221]">{inv.email}</span>
                  <SelectChip label="" value={inv.role} options={MEMBER_ROLES} onChange={(r) => setInvites((prev) => prev.map((x, xi) => (xi === i ? { ...x, role: r } : x)))} />
                  <button type="button" aria-label={`Remove ${inv.email}`} onClick={() => setInvites((prev) => prev.filter((_, xi) => xi !== i))} className="rounded-md p-1.5 text-[#73726c] hover:bg-[#f4f4f2] dark:hover:bg-[#2c2c2b]">
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2}><path d="M6 6l12 12M18 6 6 18" /></svg>
                  </button>
                </div>
              ))}
            </div>
          )}
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-medium ring-1 ring-[#d4d4d0] hover:bg-[#f4f4f2] dark:ring-[#3a3a38] dark:hover:bg-[#2c2c2b]">Cancel</button>
            <button type="button" onClick={send} disabled={sending || (invites.length === 0 && extractEmails(draft).length === 0)} className={`rounded-lg px-4 py-2 text-sm font-medium text-white ${CLAY_BLUE} disabled:cursor-not-allowed disabled:bg-[#e7e5de] disabled:text-[#55534c] disabled:hover:bg-[#e7e5de] dark:disabled:bg-[#2c3a33] dark:disabled:text-[#c9c8c2]`}>
              {sending ? "Sending…" : "Send invites"}
            </button>
          </div>
        </div>
      )}

      {tab === "csv" && (
        <div className="mt-5">
          {/* AUD-194: Clay's exact copy (team-invite-dialog-csv.jpg) */}
          <p className="text-sm text-[#4d4a41] dark:text-[#c9c8c2]">Upload up to 1,000 @gmail.com emails, or use SCIM for larger teams. For other domains, use Add manually.</p>
          <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => onCsvFile(e.target.files?.[0])} />
          <button
            type="button" onClick={() => fileRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); onCsvFile(e.dataTransfer.files?.[0]); }}
            className="mt-4 flex w-full flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-[#d9d9d6] px-4 py-10 text-center hover:bg-[#f7f7f5] dark:border-[#3a3a38] dark:hover:bg-[#222221]"
          >
            <span className="text-sm font-medium">Drop a CSV here or click to browse</span>
            <span className="text-[13px] text-[#73726c] dark:text-[#a3a29b]">.csv up to 1 MB</span>
          </button>
          {csvMsg && <p className="mt-3 text-sm text-[#4d4a41] dark:text-[#c9c8c2]">{csvMsg}</p>}
          {/* AUD-195: Clay's footer — Cancel + "Send invites" (grey until a CSV is staged). */}
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-medium ring-1 ring-[#d4d4d0] hover:bg-[#f4f4f2] dark:ring-[#3a3a38] dark:hover:bg-[#2c2c2b]">Cancel</button>
            <button type="button" onClick={sendCsv} disabled={csvSending || !stagedCsv || stagedCsv.emails.length === 0} className={`rounded-lg px-4 py-2 text-sm font-medium text-white ${CLAY_BLUE} disabled:cursor-not-allowed disabled:bg-[#e7e5de] disabled:text-[#55534c] disabled:hover:bg-[#e7e5de] dark:disabled:bg-[#2c3a33] dark:disabled:text-[#c9c8c2]`}>
              {csvSending ? "Sending…" : "Send invites"}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
