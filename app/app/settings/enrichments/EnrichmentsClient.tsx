"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToasts } from "@/components/app/Toasts";
import { Divider, FieldLabel } from "@/components/app/settings/controls";
import { fmtCredits } from "@/lib/pricing";
import { clearSavedData } from "./actions";

export interface SavedBucket {
  key: string;
  label: string;
  count: number;
  savedCredits: number;
}

export interface PriceRow {
  key: string;
  label: string;
  fresh: number;
  saved: number;
}

// Singular/plural for credit amounts (AUD-086): "1 credit", never "1 credits".
function creditWord(n: number): string {
  return n === 1 ? "credit" : "credits";
}

export default function EnrichmentsClient({
  buckets, totalRows, totalSavedLabel, totalSavedUsd, priceRows,
}: {
  buckets: SavedBucket[]; totalRows: number; totalSavedLabel: string;
  totalSavedUsd: string; priceRows: PriceRow[];
}) {
  const router = useRouter();
  const { push } = useToasts();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onClear() {
    setBusy(true);
    const { deleted } = await clearSavedData();
    setBusy(false);
    setConfirming(false);
    push("Saved data cleared", `${deleted} saved result${deleted === 1 ? "" : "s"} removed.`);
    router.refresh();
  }

  return (
    <div>
      <h1 className="text-[22px] font-semibold tracking-tight">Enrichments</h1>
      <p className="mt-1 max-w-[560px] text-sm text-[#73726c] dark:text-[#a3a29b]">
        Manage the saved data Quarry keeps for your workspace. When a lookup finds a result,
        the result is saved; running the same lookup again is served from your saved data at
        the saved-result price instead of a fresh lookup.
      </p>

      <div className="mt-7">
        <FieldLabel>Saved data</FieldLabel>
        {totalRows === 0 ? (
          <p className="mt-2 text-sm text-[#73726c] dark:text-[#a3a29b]">
            Nothing is saved yet. Results are saved the first time a lookup finds them.
          </p>
        ) : (
          <>
            <table className="mt-2 w-full max-w-[560px] text-left text-sm">
              <tbody>
                {buckets.map((b) => (
                  <tr key={b.key} className="border-b border-[#e7e7e4] last:border-0 dark:border-[#2c2c2b]">
                    <td className="py-2.5 pr-4">{b.label}</td>
                    <td className="py-2.5 pr-4 text-right font-medium">{b.count.toLocaleString("en-US")}</td>
                    <td className="py-2.5 text-right text-[#73726c] dark:text-[#a3a29b]">
                      {b.savedCredits > 0 ? `${fmtCredits(b.savedCredits)} ${creditWord(b.savedCredits)} saved` : ""}
                    </td>
                  </tr>
                ))}
                <tr>
                  <td className="py-2.5 pr-4 font-semibold">Total saved results</td>
                  <td className="py-2.5 pr-4 text-right font-semibold">{totalRows.toLocaleString("en-US")}</td>
                  <td className="py-2.5 text-right font-semibold">
                    {totalSavedLabel} {creditWord(buckets.reduce((s, b) => s + b.savedCredits, 0))} saved (${totalSavedUsd})
                  </td>
                </tr>
              </tbody>
            </table>

            <div className="mt-5">
              {!confirming ? (
                <button
                  type="button"
                  onClick={() => setConfirming(true)}
                  className="rounded-lg px-3.5 py-2 text-sm font-medium text-[#b3261e] ring-1 ring-[#e3b6b2] hover:bg-[#fdf1f0] dark:ring-[#5a2b28] dark:hover:bg-[#2a1715]"
                >
                  Clear saved data
                </button>
              ) : (
                <div className="flex max-w-[560px] items-center gap-3 rounded-xl bg-[#fdf1f0] px-4 py-3 dark:bg-[#2a1715]">
                  <p className="min-w-0 flex-1 text-sm">
                    Delete all {totalRows.toLocaleString("en-US")} saved results? Repeat lookups will
                    run fresh and be charged the full price.
                  </p>
                  <button
                    type="button" disabled={busy} onClick={onClear}
                    className="shrink-0 rounded-lg bg-[#b3261e] px-3.5 py-2 text-sm font-medium text-white hover:bg-[#961d17] disabled:opacity-50"
                  >
                    {busy ? "Clearing..." : "Clear saved data"}
                  </button>
                  <button
                    type="button" disabled={busy} onClick={() => setConfirming(false)}
                    className="shrink-0 rounded-lg px-3 py-2 text-sm font-medium ring-1 ring-[#d4d4d0] hover:bg-white dark:ring-[#3a3a38] dark:hover:bg-[#1d1d1c]"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <div className="mt-9">
        <Divider />
        <div className="mt-6">
          <FieldLabel helper="What each action costs per row, fresh and from saved data.">
            Lookup prices
          </FieldLabel>
          <table className="mt-3 w-full max-w-[560px] text-left text-sm">
            <thead>
              <tr className="text-[13px] text-[#73726c] dark:text-[#a3a29b]">
                <th className="py-2 pr-4 font-medium">Action</th>
                <th className="py-2 pr-4 text-right font-medium">Fresh lookup</th>
                <th className="py-2 text-right font-medium">Saved result</th>
              </tr>
            </thead>
            <tbody>
              {priceRows.map((p) => (
                <tr key={p.key} className="border-t border-[#e7e7e4] dark:border-[#2c2c2b]">
                  <td className="py-2.5 pr-4">{p.label}</td>
                  <td className="py-2.5 pr-4 text-right">{fmtCredits(p.fresh)} {creditWord(p.fresh)}</td>
                  <td className="py-2.5 text-right">{fmtCredits(p.saved)} {creditWord(p.saved)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-4 max-w-[560px] text-[13px] leading-relaxed text-[#73726c] dark:text-[#a3a29b]">
            You never pay twice for the same contact. Before a paid action runs, each row is
            checked against your workspace on email, company domain and LinkedIn URL; a match
            is served from your saved data instead of a new paid lookup.
          </p>
        </div>
      </div>
    </div>
  );
}
