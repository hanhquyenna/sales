"use client";

import { useState } from "react";
import { useToasts } from "@/components/app/Toasts";
import { AppButton } from "@/components/ui/buttons";
import { fieldCls } from "@/components/ui/fields";

interface Account { accountKey: string; vendor: string; label: string; dailyCapUsd: number | null }
interface Profile { vendor: string; reuseHours: number }

function Setting({ name, label, initial, target }: {
  name: string;
  label: "Daily cap (USD)" | "Reuse hours";
  initial: number | null;
  target: { accountKey: string } | { vendor: string };
}) {
  const isCap = "accountKey" in target;
  const [value, setValue] = useState(initial === null ? "" : String(initial));
  const [saved, setSaved] = useState(value);
  const [saving, setSaving] = useState(false);
  const { push } = useToasts();

  return (
    <form className="flex flex-wrap items-center gap-2 border-t border-line px-3 py-2 hover:bg-cream/50"
      onSubmit={async (event) => {
        event.preventDefault();
        setSaving(true);
        try {
          const key = isCap ? "dailyCapUsd" : "reuseHours";
          const response = await fetch("/api/admin/vendors", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...target, [key]: value === "" ? null : Number(value) }),
          });
          if (!response.ok) {
            const result = await response.json().catch(() => null);
            throw new Error(result?.error || "Could not save search setting.");
          }
          setSaved(value);
          push("Search setting saved");
        } catch (error) {
          push((error as Error).message);
        } finally {
          setSaving(false);
        }
      }}>
      <label className="flex flex-1 flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-medium">{name}, {label}</span>
        <input className={`${fieldCls} w-28`} type="number" min={0} step={isCap ? "any" : 1}
          max={isCap ? undefined : 2_147_483_647} required={!isCap} disabled={saving}
          value={value} onChange={(event) => setValue(event.target.value)} />
      </label>
      <AppButton type="submit" disabled={saving || value === saved}>Save</AppButton>
    </form>
  );
}

export default function VendorSearchSettings({ accounts, profiles }: { accounts: Account[]; profiles: Profile[] }) {
  return (
    <section className="mt-6 rounded-lg border border-line bg-white">
      <h2 className="px-3 py-2.5 text-lg font-semibold">Search settings</h2>
      <div className="max-h-80 overflow-auto">
        {accounts.map(({ accountKey, vendor, label, dailyCapUsd }) => (
          <Setting key={accountKey} name={label === vendor ? vendor : `${vendor}, ${label}`} label="Daily cap (USD)"
            initial={dailyCapUsd} target={{ accountKey }} />
        ))}
        {profiles.map(({ vendor, reuseHours }) => (
          <Setting key={`profile:${vendor}`} name={vendor} label="Reuse hours" initial={reuseHours} target={{ vendor }} />
        ))}
        {!accounts.length && !profiles.length && <div className="border-t border-line p-3 text-sm">Not found</div>}
      </div>
    </section>
  );
}
