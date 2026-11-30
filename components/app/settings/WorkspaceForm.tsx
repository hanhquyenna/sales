"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AvatarEditor, CLAY_BLUE, Divider, FieldLabel, IconInput } from "./controls";
import { useToasts } from "../Toasts";

const buildingIcon = (
  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16" /><path d="M16 9h3a1 1 0 0 1 1 1v11M2 21h20" /><path d="M8 7h2M8 11h2M8 15h2" /></svg>
);
const mailIcon = (
  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.8}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>
);

export default function WorkspaceForm({
  workspaceName, workspaceInitials, workspaceAvatar, billingEmail, ownerEmail, betaEnrolled,
}: {
  workspaceName: string; workspaceInitials: string; workspaceAvatar: string | null;
  billingEmail: string; ownerEmail: string; betaEnrolled: boolean;
}) {
  const router = useRouter();
  const { push } = useToasts();
  const [name, setName] = useState(workspaceName);
  const [email, setEmail] = useState(billingEmail);
  const [saving, setSaving] = useState(false);
  const dirty = name.trim() !== workspaceName || email.trim() !== billingEmail;

  async function save() {
    setSaving(true);
    const res = await fetch("/api/settings/workspace", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, billingEmail: email }),
    });
    const j = await res.json().catch(() => ({}));
    setSaving(false);
    if (res.ok) { push("Saved", "Workspace settings updated."); router.refresh(); }
    else push("Save failed", j.error || "");
  }

  return (
    <div>
      <h1 className="text-[22px] font-semibold tracking-tight">Workspace settings</h1>

      <div className="mt-7">
        <AvatarEditor endpoint="/api/settings/workspace/avatar" dataUrl={workspaceAvatar} initials={workspaceInitials} size={96} shape="square" tone="ink" />
      </div>

      <div className="mt-8"><Divider /></div>

      <div className="mt-7 space-y-6">
        <div>
          <FieldLabel helper="A human-friendly label for your workspace.">Workspace name</FieldLabel>
          <div className="mt-2.5">
            <IconInput icon={buildingIcon} value={name} onChange={(e) => setName(e.target.value)} placeholder="Workspace name" />
          </div>
        </div>
        <div>
          <FieldLabel helper="The email address to use for all billing related emails">Billing email</FieldLabel>
          <div className="mt-2.5">
            <IconInput icon={mailIcon} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={ownerEmail} />
          </div>
        </div>
        <button
          type="button" onClick={save} disabled={!dirty || saving}
          className={`rounded-lg px-4 py-2 text-sm font-medium text-white ${CLAY_BLUE} disabled:cursor-not-allowed disabled:bg-[#e7e5de] disabled:text-[#55534c] disabled:hover:bg-[#e7e5de] dark:disabled:bg-[#2c3a33] dark:disabled:text-[#c9c8c2]`}
        >
          {saving ? "Saving…" : "Save"}
        </button>
      </div>

      <div className="mt-10"><Divider /></div>

      <div className="mt-7">
        <FieldLabel>Notifications</FieldLabel>
        <p className="mt-1.5 max-w-[640px] text-sm font-medium text-[#4d4a41] dark:text-[#c9c8c2]">
          Connect Slack to your workspace. Once connected, you can configure specific channels to receive notifications elsewhere in the product.
        </p>
        <div className="mt-4 inline-flex items-center gap-3 rounded-xl border border-[#e0e0dc] px-4 py-3 dark:border-[#2c2c2b]">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#4a154b] text-sm font-bold text-white" aria-hidden="true">#</span>
          <Link href="/app/settings/connections?connect=slack" className="rounded-lg px-3 py-1.5 text-sm font-medium ring-1 ring-[#d4d4d0] hover:bg-[#f4f4f2] dark:ring-[#3a3a38] dark:hover:bg-[#1d1d1c]">
            Connect to Slack
          </Link>
        </div>
      </div>

      <div className="mt-10"><Divider /></div>

      <div className="mt-7 pb-4">
        <FieldLabel>Beta program</FieldLabel>
        <p className="mt-1.5 text-sm font-medium text-[#4d4a41] dark:text-[#c9c8c2]">
          {betaEnrolled ? "This workspace is enrolled in our beta program." : "This workspace is not enrolled in our beta program."}
        </p>
      </div>
    </div>
  );
}
