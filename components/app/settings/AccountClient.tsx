"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AvatarEditor, CLAY_BLUE, Divider, FieldLabel, inputCls, Modal } from "./controls";
import { useToasts } from "../Toasts";

const personIcon = (
  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.8}><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6" /></svg>
);
const mailIcon = (
  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.8}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>
);

type Tab = "details" | "security" | "api-key";

export default function AccountClient({
  tab, name, email, avatarData, initials, createdAt, updatedAt, apiKeyPrefix,
}: {
  tab: Tab; name: string; email: string; avatarData: string | null; initials: string;
  createdAt: string; updatedAt: string; apiKeyPrefix: string | null;
}) {
  const router = useRouter();
  const { push } = useToasts();
  const [nameVal, setNameVal] = useState(name);
  const [saving, setSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [signInOpen, setSignInOpen] = useState(false);

  async function saveName() {
    setSaving(true);
    const res = await fetch("/api/settings/account", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: nameVal }) });
    setSaving(false);
    if (res.ok) { push("Saved", "Your profile was updated."); router.refresh(); }
    else push("Save failed", "");
  }

  async function logout(all: boolean) {
    await fetch(all ? "/api/settings/account/logout-all" : "/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const tabCls = (t: Tab) =>
    `border-b-2 px-1 pb-2.5 text-sm ${tab === t ? "border-[#0a7a44] font-medium text-[#0a7a44]" : "border-transparent text-[#3c3b36] hover:text-black dark:text-[#c9c8c2] dark:hover:text-white"}`;

  return (
    <div>
      <h1 className="text-[26px] font-semibold tracking-tight">Your profile</h1>
      <div className="mt-5 flex gap-5 border-b border-[#e7e7e4] dark:border-[#2c2c2b]">
        <a href="/app/settings/account" className={tabCls("details")}>Your details</a>
        <a href="/app/settings/account?accountTab=security" className={tabCls("security")}>Security</a>
        <a href="/app/settings/account?accountTab=api-key" className={tabCls("api-key")}>API key (legacy)</a>
      </div>

      {tab === "details" && (
        <div className="mt-7">
          <AvatarEditor endpoint="/api/settings/account/avatar" dataUrl={avatarData} initials={initials} size={96} shape="square" tone="teal" uploadBlue align="right" />
          <div className="mt-8"><Divider /></div>
          <div className="mt-7 space-y-6">
            <div>
              <FieldLabel helper="The name associated with this account">Name</FieldLabel>
              <div className="relative mt-2.5 w-full max-w-[480px]">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#73726c]">{personIcon}</span>
                <input value={nameVal} onChange={(e) => setNameVal(e.target.value)} className={`${inputCls} field-app-icon`} />
              </div>
            </div>
            <div>
              <FieldLabel helper="The email address associated with this account">Email</FieldLabel>
              <div className="relative mt-2.5 w-full max-w-[480px]">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#a3a29b]">{mailIcon}</span>
                <input value={email} disabled className="w-full max-w-[480px] rounded-lg border border-[#e3e3e0] bg-[#f4f4f2] px-3 py-2 pl-9 text-sm text-[#a3a29b] dark:border-[#2c2c2b] dark:bg-[#1d1d1c]" />
              </div>
            </div>
            <button
              type="button" onClick={saveName} disabled={saving || nameVal.trim() === name || !nameVal.trim()}
              className={`rounded-lg px-4 py-2 text-sm font-medium text-white ${CLAY_BLUE} disabled:cursor-not-allowed disabled:bg-[#e7e5de] disabled:text-[#55534c] disabled:hover:bg-[#e7e5de] dark:disabled:bg-[#2c3a33] dark:disabled:text-[#c9c8c2]`}
            >
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
          <div className="mt-10"><Divider /></div>
          <div className="mt-7 pb-4">
            <FieldLabel>Account deletion</FieldLabel>
            <button
              type="button" onClick={() => setDeleteOpen(true)}
              className="mt-3.5 flex items-center gap-2 rounded-lg bg-[#e0245e] px-4 py-2 text-sm font-medium text-white hover:bg-[#c81e52]"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="M4 7h16M9 7V4h6v3M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13" /></svg>
              Delete account
            </button>
          </div>
        </div>
      )}

      {tab === "security" && (
        <div className="mt-7">
          <div className="space-y-6">
            <div>
              <div className="text-sm font-semibold">Account created at</div>
              <div className="mt-1 text-sm text-[#4d4a41] dark:text-[#c9c8c2]">{createdAt}</div>
            </div>
            <div>
              <div className="text-sm font-semibold">Updated at</div>
              <div className="mt-1 text-sm text-[#4d4a41] dark:text-[#c9c8c2]">{updatedAt}</div>
            </div>
            <div>
              <div className="text-sm font-semibold">Login type</div>
              <div className="mt-1 flex items-center gap-1.5 text-sm text-[#4d4a41] dark:text-[#c9c8c2]">
                <span className="text-[#73726c]">{mailIcon}</span> Email and password
              </div>
            </div>
          </div>
          <div className="mt-8"><Divider /></div>
          <div className="mt-7">
            <FieldLabel helper="Switch between sign-in methods, or change the email tied to your account.">Change how you sign in</FieldLabel>
            <button type="button" onClick={() => setSignInOpen(true)} className="mt-3.5 rounded-lg px-3.5 py-2 text-sm font-medium ring-1 ring-[#d4d4d0] hover:bg-[#f4f4f2] dark:ring-[#3a3a38] dark:hover:bg-[#1d1d1c]">
              Change sign-in
            </button>
          </div>
          <div className="mt-8"><Divider /></div>
          <div className="mt-7">
            <FieldLabel helper="Log out of this active session.">Log out</FieldLabel>
            <button type="button" onClick={() => logout(false)} className={`mt-3.5 flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white ${CLAY_BLUE}`}>
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></svg>
              Log out
            </button>
          </div>
          <div className="mt-8"><Divider /></div>
          <div className="mt-7 pb-4">
            <FieldLabel helper="Log out of all active sessions for your account, on every device.">Log out of all sessions</FieldLabel>
            <button type="button" onClick={() => logout(true)} className="mt-3.5 rounded-lg px-3.5 py-2 text-sm font-medium ring-1 ring-[#d4d4d0] hover:bg-[#f4f4f2] dark:ring-[#3a3a38] dark:hover:bg-[#1d1d1c]">
              Log out of all sessions
            </button>
          </div>
        </div>
      )}

      {tab === "api-key" && <ApiKeySection initialPrefix={apiKeyPrefix} />}

      {deleteOpen && <DeleteAccountModal email={email} onClose={() => setDeleteOpen(false)} />}
      {signInOpen && <ChangeSignInModal onClose={() => setSignInOpen(false)} />}
    </div>
  );
}

function ApiKeySection({ initialPrefix }: { initialPrefix: string | null }) {
  const { push } = useToasts();
  const [prefix, setPrefix] = useState(initialPrefix);
  const [rawKey, setRawKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function create() {
    setBusy(true);
    const res = await fetch("/api/workspace/key", { method: "POST" });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok) { setRawKey(j.rawKey); setPrefix(j.prefix); }
    else push("Could not create a key", j.error || "");
  }

  async function copy() {
    if (!rawKey) return;
    try { await navigator.clipboard.writeText(rawKey); push("Copied", "The API key is on your clipboard."); }
    catch { push("Copy failed", "Select the key and copy it manually."); }
  }

  return (
    <div className="mt-7">
      <div className="text-sm font-semibold">API key (legacy)</div>
      <p className="mt-1 max-w-[860px] text-[13px] leading-relaxed text-[#73726c] dark:text-[#a3a29b]">
        Older single-token key still used by some integrations and early API automations. This key is not used for the
        public API. Do not share it with others, or expose it in the browser or other client-side code.
      </p>
      {prefix && !rawKey && (
        <p className="mt-4 text-sm">Current key: <code className="rounded bg-[#f4f4f2] px-2 py-0.5 font-mono text-[13px] ring-1 ring-[#e0e0dc] dark:bg-[#1d1d1c] dark:ring-[#2c2c2b]">{prefix}</code></p>
      )}
      {rawKey && (
        <div className="mt-4 max-w-[860px] rounded-xl bg-[#f7f7f5] p-4 ring-1 ring-[#e0e0dc] dark:bg-[#1d1d1c] dark:ring-[#2c2c2b]">
          <div className="text-sm font-medium">Your new API key</div>
          <div className="mt-2 flex items-center gap-2">
            <code className="min-w-0 flex-1 truncate rounded-lg bg-white px-3 py-2 font-mono text-[13px] ring-1 ring-[#e0e0dc] dark:bg-[#141413] dark:ring-[#2c2c2b]">{rawKey}</code>
            <button type="button" onClick={copy} className={`rounded-lg px-3.5 py-2 text-sm font-medium text-white ${CLAY_BLUE}`}>Copy</button>
          </div>
          <p className="mt-2 text-[13px] text-[#73726c] dark:text-[#a3a29b]">Copy this key now. It will not be shown in full again, and creating a new key replaces this one.</p>
        </div>
      )}
      <button
        type="button" onClick={create} disabled={busy}
        className="mt-5 w-full max-w-[860px] rounded-lg py-2.5 text-sm font-medium ring-1 ring-[#d4d4d0] hover:bg-[#f4f4f2] disabled:opacity-50 dark:ring-[#3a3a38] dark:hover:bg-[#1d1d1c]"
      >
        {busy ? "Creating…" : "Create API key"}
      </button>
    </div>
  );
}

function DeleteAccountModal({ email, onClose }: { email: string; onClose: () => void }) {
  const router = useRouter();
  const { push } = useToasts();
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const matches = confirm.trim().toLowerCase() === email.toLowerCase();

  async function del() {
    setBusy(true);
    const res = await fetch("/api/settings/account", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ confirmEmail: confirm }) });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok) { router.push("/signup"); router.refresh(); }
    else push("Could not delete the account", j.error || "");
  }

  return (
    <Modal title="Delete account" onClose={onClose} width="max-w-[480px]">
      <p className="text-sm leading-relaxed text-[#4d4a41] dark:text-[#c9c8c2]">
        This permanently deletes your account, your workspace, and everything in it, including tables, credits and
        orders. This cannot be undone.
      </p>
      <label className="mt-4 block">
        <span className="text-sm font-medium">Type your account email to confirm</span>
        <input value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder={email} className={`${inputCls} mt-2`} />
      </label>
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-medium ring-1 ring-[#d4d4d0] hover:bg-[#f4f4f2] dark:ring-[#3a3a38] dark:hover:bg-[#2c2c2b]">Cancel</button>
        <button type="button" onClick={del} disabled={!matches || busy} className="rounded-lg bg-[#e0245e] px-4 py-2 text-sm font-medium text-white hover:bg-[#c81e52] disabled:cursor-not-allowed disabled:opacity-40">
          {busy ? "Deleting…" : "Delete account"}
        </button>
      </div>
    </Modal>
  );
}

function ChangeSignInModal({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const { push } = useToasts();
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    setBusy(true);
    setError("");
    const res = await fetch("/api/settings/account/change-signin", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ newEmail, newPassword, currentPassword }),
    });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok) { push("Sign-in updated", "Your sign-in details were changed."); onClose(); router.refresh(); }
    else setError(j.error || "Something went wrong.");
  }

  return (
    <Modal title="Change sign-in" onClose={onClose} width="max-w-[480px]">
      <div className="space-y-4">
        <label className="block">
          <span className="text-sm font-medium">New email <span className="font-normal text-[#73726c]">(optional)</span></span>
          <input type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} className={`${inputCls} mt-1.5`} placeholder="you@company.com" />
        </label>
        <label className="block">
          <span className="text-sm font-medium">New password <span className="font-normal text-[#73726c]">(optional)</span></span>
          <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className={`${inputCls} mt-1.5`} placeholder="At least 8 characters" />
        </label>
        <label className="block">
          <span className="text-sm font-medium">Current password</span>
          <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className={`${inputCls} mt-1.5`} />
        </label>
        {error && <p className="text-sm text-[#b3261e]">{error}</p>}
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-medium ring-1 ring-[#d4d4d0] hover:bg-[#f4f4f2] dark:ring-[#3a3a38] dark:hover:bg-[#2c2c2b]">Cancel</button>
        <button type="button" onClick={submit} disabled={busy || !currentPassword} className={`rounded-lg px-4 py-2 text-sm font-medium text-white ${CLAY_BLUE} disabled:cursor-not-allowed disabled:bg-[#e7e5de] disabled:text-[#55534c] disabled:hover:bg-[#e7e5de]`}>
          {busy ? "Saving…" : "Save changes"}
        </button>
      </div>
    </Modal>
  );
}
