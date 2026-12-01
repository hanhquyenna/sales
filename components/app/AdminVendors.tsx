"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useToasts } from "./Toasts";
import type { TrackedPriceView } from "./VendorTracking";

// Vendors + routing on ONE page (AUD-249, merged structure per the
// 1 Dec 12:43 amendment). Per action: the vendor chain in the
// engine's real order (ROUTING — order between vendors, edited via
// /api/admin/chains, the same table the engine reads) and, inside
// each vendor, its account stack (FALLBACK — order between accounts,
// edited via the vendors API). Every status shown is live state
// written by the worker's sync (AUD-249a) or by the router itself;
// an account whose sync has never reported shows "Checking", never
// a claim. Keys are referenced by NAME only — values live in the
// Mac 2 key file and never reach this page.

export interface ServicePriceView {
  actionKey: string;
  label: string;
  costNativeLabel: string;
  costCredits: number | null;
  costCreditsApprox: boolean;
  sellCredits: number | null;
  margin: number | null;
  sourceDateLabel: string;
}

export interface AccountCapacityView {
  actionKey: string;
  label: string;
  short: string;
  paid: number | null;
  free: number | null;
  unlimited: boolean;
}

export interface AdminAccountView {
  accountKey: string;
  vendor: string;
  label: string;
  enabled: boolean;
  stackIndex: number;
  connectionType: string; // api_key | oauth | session
  apiKeyRef: string | null;
  sessionRef: string | null;
  sessionState: string; // "" | alive | expired | unreachable
  sessionDetail: string;
  sessionCheckedLabel: string | null;
  status: string; // connected | not_configured | disabled | stale
  statusReason: string;
  // Worker sync health (AUD-249a): "" = never reported (Checking).
  healthState: string; // "" | healthy | unhealthy
  healthDetail: string;
  healthCheckedLabel: string | null;
  actionHealth: Array<{ action: string; label: string; detail: string }>;
  balanceUnit: string;
  unitSingular: string;
  balanceNative: number | null;
  freeBalanceNative: number | null;
  baselineNative: number | null;
  freeBaselineNative: number | null;
  freeUsedNative: number | null;
  paidOurCredits: number | null;
  freeOurCredits: number | null;
  paidBaselineOurCredits: number | null;
  freeBaselineOurCredits: number | null;
  paidBarPct: number | null;
  freeBarPct: number | null;
  creditsPerNative: number | null;
  usdPerNative: number | null;
  lastSyncedLabel: string | null;
  syncSource: string;
  stale: boolean;
  badResults: number;
  freeResetsAtISO: string | null;
  freeResetsLabel: string | null;
  capacities: AccountCapacityView[];
}

export interface SupportedVendorView {
  vendor: string;
  does: string;
  connectionType: string;
  doors: Array<"api_key" | "oauth" | "session">;
  defaultLabel: string;
  defaultKeyRef: string | null;
  balanceUnit: string;
  unitSingular: string;
  nativeToUsd: number | null;
  creditsPerNative: number | null;
  balanceSync: boolean;
  multiAccountTerms: "allowed" | "banned" | "not_tracked";
  multiAccountNote: string;
  oauthScopes?: string[];
  oauthStartUrl?: string;
  actions: Array<{ actionKey: string; short: string; priceUsd: number }>;
}

export interface VendorBlockView {
  vendor: string; // registry/account vendor (accounts hang off this)
  displayVendor?: string; // chain-step name when it differs (keyless step)
  logo: string | null;
  does: string;
  connectionType: string;
  doors: Array<"api_key" | "oauth" | "session">;
  balanceSync: boolean;
  multiAccountTerms: "allowed" | "banned" | "not_tracked";
  multiAccountNote: string;
  defaultLabel: string;
  defaultKeyRef: string | null;
  accounts: AdminAccountView[];
  accountCount: number;
  connectedCount: number;
  pooledOurCredits: number | null;
  servicePrice: ServicePriceView | null;
  otherActions: string[];
  // chain-step facts (absent in the Not routed section)
  pool?: "free" | "paid" | "any";
  confirmed?: boolean;
  asyncOnly?: boolean;
  reason?: string;
}

export interface ActionSectionView {
  actionKey: string;
  label: string;
  sellCredits: number | null;
  sellable: boolean;
  editable: boolean;
  activity: { queued: number; running: number };
  steps: VendorBlockView[];
  candidates: Array<{ vendor: string; does: string }>;
}

export interface OutcomeSectionView {
  actionKey: string;
  label: string;
  sellCredits: number;
  suppliers: Array<{
    vendor: string;
    markets: string;
    guaranteeTerms: string;
    billingTrigger: string;
    pipelineStatus: string;
    prices: TrackedPriceView[];
  }>;
}

function fmt(n: number): string {
  return n.toLocaleString("en-GB", { maximumFractionDigits: 2 });
}

function fmtInt(n: number): string {
  return Math.floor(n).toLocaleString("en-GB");
}

function fmtRate(n: number): string {
  return parseFloat(n.toPrecision(3)).toLocaleString("en-GB", { maximumFractionDigits: 5 });
}

function toCredits(native: number, rate: number | null): number | null {
  return rate != null ? Math.round(native * rate * 100) / 100 : null;
}

async function api(method: string, url: string, body: Record<string, unknown>): Promise<{ ok: boolean; data: any }> {
  const res = await fetch(url, {
    method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  return { ok: res.ok, data: await res.json().catch(() => ({})) };
}

const vendorsApi = (method: string, body: Record<string, unknown>) => api(method, "/api/admin/vendors", body);
const chainsApi = (body: Record<string, unknown>) => api("POST", "/api/admin/chains", body);

const btnCls = "rounded-full bg-white px-3 py-1.5 text-xs font-semibold ring-1 ring-line hover:bg-cream-dark/60 disabled:opacity-50";
const arrowCls = "flex h-6 w-6 items-center justify-center rounded-full bg-white text-sm ring-1 ring-line hover:bg-cream-dark/60 disabled:opacity-40";

// ---------------------------------------------------------------- bars
function BigBar({ pct }: { pct: number }) {
  const color = pct > 50 ? "bg-emerald-500" : pct > 20 ? "bg-amber-500" : "bg-red-500";
  return (
    <div className="h-3.5 overflow-hidden rounded-full bg-cream-dark">
      <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
    </div>
  );
}

function SmallBar({ pct }: { pct: number }) {
  const color = pct > 50 ? "bg-emerald-500" : pct > 20 ? "bg-amber-500" : "bg-red-500";
  return (
    <div className="h-2 overflow-hidden rounded-full bg-cream-dark">
      <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
    </div>
  );
}

// Live countdown to a free-pool reset (9Router Quota Tracker
// pattern): recomputed on a timer from the stored timestamp, so the
// number on screen is never a stale string.
function ResetCountdown({ iso }: { iso: string }) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);
  const diff = new Date(iso).getTime() - nowMs;
  if (!Number.isFinite(diff) || diff <= 0) return null;
  const mins = Math.floor(diff / 60000);
  const label = mins >= 1440 ? `${Math.floor(mins / 1440)}d ${Math.floor((mins % 1440) / 60)}h`
    : mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m`
    : `${mins}m`;
  return <span> · resets in {label}</span>;
}

// ------------------------------------------------------- record balance
function RecordBalancePanel({ account, onDone }: { account: AdminAccountView; onDone: () => void }) {
  const { push } = useToasts();
  const [paid, setPaid] = useState(account.balanceNative != null ? String(account.balanceNative) : "");
  const [free, setFree] = useState(account.freeBalanceNative != null ? String(account.freeBalanceNative) : "");
  const [resetDate, setResetDate] = useState(account.freeResetsAtISO ? account.freeResetsAtISO.slice(0, 10) : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const unit = account.balanceUnit || "credits";
  const paidNum = paid.trim() === "" ? null : Number(paid);
  const freeNum = free.trim() === "" ? null : Number(free);
  const paidCredits = paidNum != null && Number.isFinite(paidNum) ? toCredits(paidNum, account.creditsPerNative) : null;
  const freeCredits = freeNum != null && Number.isFinite(freeNum) ? toCredits(freeNum, account.creditsPerNative) : null;

  async function save() {
    const body: Record<string, unknown> = { accountKey: account.accountKey };
    if (paidNum != null) {
      if (!Number.isFinite(paidNum) || paidNum < 0) { setError("Balances must be numbers of 0 or more."); return; }
      body.balanceNative = paidNum;
    }
    if (freeNum != null) {
      if (!Number.isFinite(freeNum) || freeNum < 0) { setError("Balances must be numbers of 0 or more."); return; }
      body.freeBalanceNative = freeNum;
    }
    const resetChanged = resetDate !== (account.freeResetsAtISO ? account.freeResetsAtISO.slice(0, 10) : "");
    if (resetChanged) body.freeResetsAt = resetDate ? new Date(`${resetDate}T00:00:00.000Z`).toISOString() : null;
    if (body.balanceNative === undefined && body.freeBalanceNative === undefined && !resetChanged) {
      setError("Enter a paid or free balance first."); return;
    }
    setBusy(true);
    const { ok } = await vendorsApi("PATCH", body);
    setBusy(false);
    if (ok) { push("Balance recorded", `${account.label}: the bar now reads from these numbers`); onDone(); }
    else push("Update failed", "The balance was not saved");
  }

  const inputCls = "h-9 w-full rounded-lg border border-line bg-white px-3 text-sm outline-none focus:border-[#b9b7b0]";
  return (
    <div className="mt-4 rounded-xl bg-cream p-4">
      <div className="text-sm font-semibold">Record balance from the vendor dashboard</div>
      <p className="mt-0.5 text-xs text-ink-soft">
        {account.vendor} does not expose a balance the worker can read, so the balance is copied from the
        vendor dashboard — the worker&apos;s sync still proves the key itself. Recording sets the bar&apos;s
        total to the same numbers and stamps the sync time. Leave a field empty to keep its current value.
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <label className="block">
          <span className="text-xs font-medium text-ink-soft">Paid balance ({unit})</span>
          <input value={paid} onChange={(e) => setPaid(e.target.value)} inputMode="decimal" className={inputCls} placeholder="e.g. 1900" />
          {paidCredits != null && <span className="mt-1 block text-xs text-ink-soft">= {fmt(paidCredits)} BeeBlast credits</span>}
        </label>
        <label className="block">
          <span className="text-xs font-medium text-ink-soft">Free pool ({unit})</span>
          <input value={free} onChange={(e) => setFree(e.target.value)} inputMode="decimal" className={inputCls} placeholder="e.g. 50" />
          {freeCredits != null && <span className="mt-1 block text-xs text-ink-soft">= {fmt(freeCredits)} BeeBlast credits</span>}
        </label>
        <label className="block">
          <span className="text-xs font-medium text-ink-soft">Free pool resets on</span>
          <input type="date" value={resetDate} onChange={(e) => setResetDate(e.target.value)} className={inputCls} />
        </label>
      </div>
      {error && <p className="mt-2 text-xs font-medium text-red-700">{error}</p>}
      <div className="mt-3 flex gap-2">
        <button onClick={save} disabled={busy} className="rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50">
          {busy ? "Saving…" : "Save balance"}
        </button>
        <button onClick={onDone} className="rounded-full bg-white px-4 py-1.5 text-xs font-semibold ring-1 ring-line">Cancel</button>
      </div>
    </div>
  );
}

// ------------------------------------------------------------ account row
function AccountRow({
  account, spec, stackCount, onChanged,
}: {
  account: AdminAccountView;
  spec: SupportedVendorView | undefined;
  stackCount: number;
  onChanged: () => void;
}) {
  const { push } = useToasts();
  const [showBalance, setShowBalance] = useState(false);
  const [confirmingRemove, setConfirmingRemove] = useState(false);
  const [busy, setBusy] = useState(false);
  const isSession = account.connectionType === "session";

  const disabled = !account.enabled || account.status === "disabled";
  async function patch(body: Record<string, unknown>, okMsg?: string) {
    setBusy(true);
    const { ok } = await vendorsApi("PATCH", { accountKey: account.accountKey, ...body });
    setBusy(false);
    if (ok) { if (okMsg) push(okMsg); onChanged(); }
    else push("Update failed", "The account was not changed");
  }
  async function remove() {
    setBusy(true);
    const res = await fetch("/api/admin/vendors", {
      method: "DELETE", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accountKey: account.accountKey }),
    });
    setBusy(false);
    if (res.ok) { push("Account removed", `${account.label} is off the platform`); onChanged(); }
    else push("Remove failed", "The account was not removed");
  }

  // The connection state IS the control (owner rule): the pill says
  // what is true right now, and the actions beside it are the way to
  // change it. Every string here is live worker/router state.
  let pill: React.ReactNode;
  if (isSession) {
    pill = account.sessionState === "alive"
      ? <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-900">Session live</span>
      : account.sessionState === "expired"
        ? <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-900">Session expired — sign-in needed</span>
        : account.sessionState === "unreachable"
          ? <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">Session check failed</span>
          : <span className="rounded-full bg-cream-dark px-2.5 py-0.5 text-xs font-semibold text-ink-soft">Checking — no worker sync yet</span>;
  } else if (disabled) {
    pill = <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-900">Disabled</span>;
  } else if (account.healthState === "unhealthy") {
    pill = <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-900">Sync failed</span>;
  } else if (account.healthState === "healthy") {
    pill = <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-900">Connected</span>;
  } else {
    pill = <span className="rounded-full bg-cream-dark px-2.5 py-0.5 text-xs font-semibold text-ink-soft">Checking</span>;
  }

  return (
    <div className={`rounded-xl border border-line bg-white p-4 ${disabled ? "opacity-60" : ""}`}>
      <div className="flex flex-wrap items-start gap-3">
        {stackCount > 1 && (
          <div className="flex flex-col items-center gap-1 pt-0.5">
            <button aria-label="Move up in fallback order" disabled={busy || account.stackIndex === 0}
              onClick={() => patch({ move: "up" })} className={arrowCls}>↑</button>
            <span className="text-[11px] font-semibold text-ink-soft">#{account.stackIndex + 1}</span>
            <button aria-label="Move down in fallback order" disabled={busy || account.stackIndex >= stackCount - 1}
              onClick={() => patch({ move: "down" })} className={arrowCls}>↓</button>
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold">{account.label}</span>
            {pill}
            {account.badResults > 0 && (
              <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-900">
                {account.badResults} bad result{account.badResults === 1 ? "" : "s"}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-ink-soft">
            {isSession
              ? <>Held browser session{account.sessionRef ? <> · workspace {account.sessionRef}</> : null} · checked by the Mac 2 worker</>
              : <>API key <span className="font-mono font-medium text-ink">{account.apiKeyRef ?? "—"}</span> · the value stays in the Mac 2 key file</>}
          </p>

          {/* live state lines — every one written by a sync or a job */}
          {isSession ? (
            <div className="mt-1.5 text-xs text-ink-soft">
              {account.sessionDetail && <p>{account.sessionDetail}</p>}
              <p>{account.sessionCheckedLabel ? `Last checked ${account.sessionCheckedLabel}` : "No session check has reported yet — the worker on Mac 2 checks the held session and reports here."}</p>
            </div>
          ) : disabled ? (
            <p className="mt-1.5 text-xs text-ink-soft">
              Off rotation — the router skips this account.{account.statusReason ? ` Reason on record: ${account.statusReason}` : ""}
            </p>
          ) : account.healthState === "unhealthy" ? (
            <div className="mt-1.5 text-xs">
              <p className="font-medium text-red-700">{account.healthDetail || "The last sync failed."}</p>
              <p className="text-ink-soft">
                The router is skipping this account.{account.healthCheckedLabel ? ` Last checked ${account.healthCheckedLabel}.` : ""}
              </p>
            </div>
          ) : account.healthState === "healthy" ? (
            <div className="mt-1.5 text-xs text-ink-soft">
              {account.healthDetail && <p>{account.healthDetail}</p>}
              <p>
                {account.lastSyncedLabel
                  ? <>Last synced {account.lastSyncedLabel}{account.syncSource ? ` · via ${account.syncSource === "api" ? "worker sync" : account.syncSource === "manual" ? "dashboard record" : account.syncSource}` : ""}{account.stale ? " · over 24h old" : ""}</>
                  : account.healthCheckedLabel ? `Last checked ${account.healthCheckedLabel}` : ""}
              </p>
            </div>
          ) : (
            <p className="mt-1.5 text-xs text-ink-soft">
              Checking — the worker on Mac 2 has not confirmed this key yet. The account flips to Connected
              only when a sync reports the key present and passing its check.
            </p>
          )}
          {account.actionHealth.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {account.actionHealth.map((h) => (
                <span key={h.action} className="rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-medium text-red-800 ring-1 ring-red-200">
                  {h.label}: failing — {h.detail}
                </span>
              ))}
            </div>
          )}

          {/* credit bars — BeeBlast credits, native units underneath */}
          {!isSession && account.usdPerNative != null && (
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div>
                {account.paidBarPct != null ? (
                  <>
                    <BigBar pct={account.paidBarPct} />
                    <p className="mt-1 text-xs">
                      <span className="font-semibold">{fmt(account.paidOurCredits ?? 0)} of {fmt(account.paidBaselineOurCredits ?? 0)} BeeBlast credits</span>
                      <span className="text-ink-soft"> paid · {fmt(account.balanceNative ?? 0)} {account.balanceUnit} on the vendor</span>
                    </p>
                  </>
                ) : (
                  <p className="text-xs text-ink-soft">
                    Paid balance not recorded yet — record it from the vendor dashboard and the router can spend this account.
                  </p>
                )}
              </div>
              <div>
                {account.freeBarPct != null ? (
                  <>
                    <SmallBar pct={account.freeBarPct} />
                    <p className="mt-1 text-xs">
                      <span className="font-semibold">Free pool: {fmt(account.freeOurCredits ?? 0)} of {fmt(account.freeBaselineOurCredits ?? 0)} credits left</span>
                      <span className="text-ink-soft"> · {fmt(account.freeUsedNative ?? 0)} {account.freeUsedNative === 1 ? account.unitSingular : account.balanceUnit} used{account.freeResetsAtISO && <ResetCountdown iso={account.freeResetsAtISO} />}</span>
                    </p>
                  </>
                ) : account.freeBalanceNative != null ? (
                  <p className="mt-1 text-xs">
                    <span className="font-semibold">Free pool: {fmt(account.freeOurCredits ?? 0)} BeeBlast credits</span>
                    <span className="text-ink-soft"> · {fmt(account.freeBalanceNative)} {account.balanceUnit} on the vendor{account.freeResetsAtISO && <ResetCountdown iso={account.freeResetsAtISO} />}</span>
                  </p>
                ) : (
                  <p className="text-xs text-ink-soft">No free pool recorded for this account.</p>
                )}
              </div>
            </div>
          )}
          {isSession && account.paidBarPct != null && (
            <div className="mt-3 max-w-md">
              <BigBar pct={account.paidBarPct} />
              <p className="mt-1 text-xs">
                <span className="font-semibold">{fmt(account.paidOurCredits ?? 0)} of {fmt(account.paidBaselineOurCredits ?? 0)} BeeBlast credits</span>
                <span className="text-ink-soft"> · {fmt(account.balanceNative ?? 0)} {account.balanceUnit} on the vendor</span>
              </p>
            </div>
          )}

          {account.capacities.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {account.capacities.map((c) => (
                <span key={c.actionKey} className="rounded-full bg-cream px-2.5 py-0.5 text-[11px] font-medium text-ink-soft ring-1 ring-line">
                  {c.unlimited
                    ? `${c.short}: unlimited (free)`
                    : c.paid == null && c.free == null
                      ? `${c.short}: no balance yet`
                      : `${c.short}: ${c.free ? `≈${fmtInt(c.free)} free` : "0 free"} · ${c.paid ? `≈${fmtInt(c.paid)} paid` : "0 paid"}`}
                </span>
              ))}
            </div>
          )}
          {!isSession && account.creditsPerNative != null && (
            <p className="mt-2 text-xs text-ink-soft">
              1 {account.unitSingular} = {fmtRate(account.creditsPerNative)} BeeBlast credits (${account.usdPerNative}).
            </p>
          )}
        </div>

        <div className="flex flex-col items-end gap-1.5">
          {!isSession && spec && !spec.balanceSync && account.usdPerNative != null && (
            <button onClick={() => setShowBalance((s) => !s)} className={btnCls}>{showBalance ? "Close" : "Record balance"}</button>
          )}
          {disabled
            ? <button disabled={busy} onClick={() => patch({ enabled: true }, "Account enabled")} className={btnCls}>Enable</button>
            : <button disabled={busy} onClick={() => patch({ enabled: false }, "Account disabled")} className={btnCls}>Disable</button>}
          {confirmingRemove ? (
            <span className="flex gap-1.5">
              <button disabled={busy} onClick={remove} className="rounded-full bg-red-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">Confirm remove</button>
              <button onClick={() => setConfirmingRemove(false)} className={btnCls}>Keep</button>
            </span>
          ) : (
            <button onClick={() => setConfirmingRemove(true)} className={btnCls}>Remove</button>
          )}
        </div>
      </div>
      {showBalance && <RecordBalancePanel account={account} onDone={() => { setShowBalance(false); onChanged(); }} />}
    </div>
  );
}

// --------------------------------------------------------- add-account door
// The doors (AUD-249b), all IN PLACE inside the vendor's block:
//  - api_key: label + key NAME. The value is never typed here — it
//    lives in ~/quarry-keys/.env on Mac 2, and the account stays in
//    Checking until the worker's sync confirms the key (validate
//    before connected, the 9Router pattern).
//  - session: label + workspace id for a held browser session.
//  - oauth: scope-first sign-in (the HubSpot pattern: scopes are
//    listed BEFORE the redirect). No router vendor offers OAuth API
//    access today, so no registry entry enables this door; the
//    renderer is here so attaching one later is registry data only.
function suggestKeyRef(spec: SupportedVendorView | undefined, used: string[]): string {
  const base = spec?.defaultKeyRef;
  if (!base) return "";
  if (!used.includes(base)) return base;
  for (let n = 2; n <= 9; n++) {
    const candidate = `${base}_${n}`;
    if (!used.includes(candidate)) return candidate;
  }
  return base;
}

function AddAccountForm({
  block, spec, usedKeyRefs, onClose, onDone,
}: {
  block: VendorBlockView;
  spec: SupportedVendorView | undefined;
  usedKeyRefs: string[];
  onClose: () => void;
  onDone: () => void;
}) {
  const { push } = useToasts();
  const doors = block.doors;
  const [door, setDoor] = useState<"api_key" | "oauth" | "session">(doors[0] ?? "api_key");
  const [label, setLabel] = useState(block.defaultLabel);
  const [keyRef, setKeyRef] = useState(() => suggestKeyRef(spec, usedKeyRefs));
  const [sessionRef, setSessionRef] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inputCls = "h-9 w-full rounded-lg border border-line bg-white px-3 text-sm outline-none focus:border-[#b9b7b0]";

  async function submit() {
    setError("");
    const body: Record<string, unknown> = { vendor: block.vendor, label: label.trim() };
    if (door === "api_key") {
      if (!keyRef.trim()) { setError("Enter the key name exactly as it appears in the Mac 2 key file."); return; }
      body.apiKeyRef = keyRef.trim();
    } else if (door === "session") {
      if (!sessionRef.trim()) { setError("Enter the workspace ID shown in the vendor account."); return; }
      body.sessionRef = sessionRef.trim();
    }
    setBusy(true);
    const { ok, data } = await vendorsApi("POST", body);
    setBusy(false);
    if (ok) {
      push("Account added in Checking state", "It flips to Connected when the worker's sync confirms it");
      onDone();
    } else {
      setError(data?.error ?? "Could not add the account");
    }
  }

  return (
    <div className="rounded-xl bg-cream p-4">
      <div className="flex items-center justify-between">
        <div className="text-sm font-semibold">Add a {block.displayVendor ?? block.vendor} account</div>
        <button onClick={onClose} className="text-xs font-semibold text-ink-soft hover:text-ink">Close</button>
      </div>
      {doors.length > 1 && (
        <div className="mt-3 flex gap-1.5">
          {doors.map((d) => (
            <button key={d} onClick={() => setDoor(d)}
              className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ${door === d ? "bg-accent text-white ring-accent" : "bg-white ring-line"}`}>
              {d === "api_key" ? "API key" : d === "session" ? "Logged-in session" : "Sign in (OAuth)"}
            </button>
          ))}
        </div>
      )}
      {door === "api_key" && (
        <div className="mt-3">
          <p className="text-xs text-ink-soft">
            Only the key&apos;s <span className="font-semibold text-ink">name</span> is stored here. The key
            value itself is never entered on this page and never stored in the platform — it lives in
            ~/quarry-keys/.env on Mac 2, and the worker reads it in place. Add the value to that file under
            this name first; the account below starts in Checking and turns Connected only when the
            worker&apos;s next sync finds the key there and its check passes.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-medium text-ink-soft">Account label</span>
              <input value={label} onChange={(e) => setLabel(e.target.value)} className={inputCls} />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-ink-soft">Key name in the Mac 2 key file</span>
              <input value={keyRef} onChange={(e) => setKeyRef(e.target.value)} className={`${inputCls} font-mono`} placeholder="e.g. ICYPEAS_API_KEY_2" />
            </label>
          </div>
        </div>
      )}
      {door === "session" && (
        <div className="mt-3">
          <p className="text-xs text-ink-soft">
            A person signs in to {block.displayVendor ?? block.vendor} once in the worker&apos;s browser
            profile on Mac 2; the platform stores only the account label and workspace ID — never a
            password. The worker checks the held session and reports it here: the account shows Session
            live only while a check says the session is alive.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-medium text-ink-soft">Account label</span>
              <input value={label} onChange={(e) => setLabel(e.target.value)} className={inputCls} />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-ink-soft">Workspace ID</span>
              <input value={sessionRef} onChange={(e) => setSessionRef(e.target.value)} className={`${inputCls} font-mono`} placeholder="e.g. 1093988" />
            </label>
          </div>
        </div>
      )}
      {door === "oauth" && (
        <div className="mt-3">
          <p className="text-xs text-ink-soft">
            Sign-in happens on {block.displayVendor ?? block.vendor}&apos;s own site — BeeBlast never sees
            the password. The access BeeBlast requests is listed before you are sent there:
          </p>
          {spec?.oauthScopes?.length ? (
            <ul className="mt-2 list-disc pl-5 text-xs text-ink-soft">
              {spec.oauthScopes.map((s) => <li key={s} className="font-mono">{s}</li>)}
            </ul>
          ) : null}
          {spec?.oauthStartUrl ? (
            <a href={spec.oauthStartUrl} className="mt-3 inline-block rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-white">
              Sign in with {block.displayVendor ?? block.vendor}
            </a>
          ) : (
            <p className="mt-2 text-xs font-medium text-amber-800">This vendor has no OAuth sign-in configured.</p>
          )}
        </div>
      )}
      {error && <p className="mt-2 text-xs font-medium text-red-700">{error}</p>}
      {door !== "oauth" && (
        <div className="mt-3 flex gap-2">
          <button onClick={submit} disabled={busy} className="rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50">
            {busy ? "Adding…" : "Add account"}
          </button>
          <button onClick={onClose} className="rounded-full bg-white px-4 py-1.5 text-xs font-semibold ring-1 ring-line">Cancel</button>
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------- vendor block
function VendorLogo({ block }: { block: VendorBlockView }) {
  if (block.logo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={block.logo} alt="" className="h-9 w-9 shrink-0 rounded-lg bg-white object-contain ring-1 ring-line" />;
  }
  const name = block.displayVendor ?? block.vendor;
  const initials = name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-forest text-xs font-bold text-white" aria-hidden>
      {initials}
    </span>
  );
}

const POOL_LABEL: Record<string, string> = { free: "Free pool", paid: "Paid", any: "Free, then paid" };

function VendorBlock({
  block, spec, usedKeyRefs, stepIndex, stepCount, actionKey, editable, plain, onChanged,
}: {
  block: VendorBlockView;
  spec: SupportedVendorView | undefined;
  usedKeyRefs: string[];
  stepIndex?: number;
  stepCount?: number;
  actionKey?: string;
  editable?: boolean;
  plain?: boolean;
  onChanged: () => void;
}) {
  const { push } = useToasts();
  const [adding, setAdding] = useState(false);
  const [confirmingRemoveStep, setConfirmingRemoveStep] = useState(false);
  const [confirmingConfirm, setConfirmingConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const name = block.displayVendor ?? block.vendor;
  const stackingBanned = block.multiAccountTerms === "banned";

  async function chainOp(body: Record<string, unknown>, okMsg: string) {
    setBusy(true);
    const { ok, data } = await chainsApi({ actionKey, vendor: block.vendor, ...body });
    setBusy(false);
    if (ok) { push(okMsg); onChanged(); }
    else push("Chain not changed", data?.error ?? "The router keeps the previous order");
  }

  return (
    <section className="rounded-2xl border border-line bg-white">
      <div className="flex flex-wrap items-start gap-3 p-4 pb-0">
        {stepIndex != null && (
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cream text-sm font-bold ring-1 ring-line">
            {stepIndex + 1}
          </span>
        )}
        <VendorLogo block={block} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold">{name}</h3>
            {block.pool && <span className="rounded-full bg-cream px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-line">{POOL_LABEL[block.pool]}</span>}
            {block.asyncOnly && <span className="rounded-full bg-cream px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-line">Session route · last resort</span>}
            {block.confirmed === false && (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">Trial — samples &amp; internal runs only</span>
            )}
          </div>
          {block.does && <p className="mt-0.5 text-xs text-ink-soft">{block.does}</p>}
          {block.reason && <p className="mt-0.5 text-xs font-medium text-ink-soft">{block.reason}</p>}
          <p className="mt-1 text-xs text-ink-soft">
            {block.accountCount} account{block.accountCount === 1 ? "" : "s"} · {block.connectedCount} connected
            {block.pooledOurCredits != null && <> · ≈ {fmt(block.pooledOurCredits)} BeeBlast credits pooled</>}
          </p>
        </div>
        {editable && stepIndex != null && !block.asyncOnly && (
          <div className="flex items-center gap-1.5">
            <button aria-label="Move vendor up in routing order" disabled={busy || stepIndex === 0}
              onClick={() => chainOp({ op: "move", dir: "up" }, "Routing order updated")} className={arrowCls}>↑</button>
            <button aria-label="Move vendor down in routing order" disabled={busy || stepCount != null && stepIndex >= stepCount - 1}
              onClick={() => chainOp({ op: "move", dir: "down" }, "Routing order updated")} className={arrowCls}>↓</button>
            {block.confirmed === false && !confirmingConfirm && (
              <button disabled={busy} onClick={() => setConfirmingConfirm(true)} className={btnCls}>Mark confirmed</button>
            )}
            {block.confirmed === false && confirmingConfirm && (
              <span className="flex gap-1.5">
                <button disabled={busy} className="rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                  onClick={() => chainOp({ op: "confirm" }, `${name} is confirmed for customer jobs`)}>
                  Smoke test passed — confirm
                </button>
                <button onClick={() => setConfirmingConfirm(false)} className={btnCls}>Not yet</button>
              </span>
            )}
            {confirmingRemoveStep ? (
              <span className="flex gap-1.5">
                <button disabled={busy} className="rounded-full bg-red-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                  onClick={() => chainOp({ op: "remove" }, `${name} removed from this chain`)}>Remove from chain</button>
                <button onClick={() => setConfirmingRemoveStep(false)} className={btnCls}>Keep</button>
              </span>
            ) : (
              <button disabled={busy} onClick={() => setConfirmingRemoveStep(true)} className={btnCls}>Remove</button>
            )}
          </div>
        )}
      </div>

      {block.servicePrice && (
        <div className="px-4 pt-2 text-xs text-ink-soft">
          <p>
            <span className="font-semibold text-ink">{block.servicePrice.label}:</span>{" "}
            vendor cost {block.servicePrice.costCredits != null ? <>{block.servicePrice.costCreditsApprox ? "≈" : ""}{fmt(block.servicePrice.costCredits)} credits</> : "—"}
            {" "}({block.servicePrice.costNativeLabel} · tracked {block.servicePrice.sourceDateLabel})
            {block.servicePrice.sellCredits != null && <> · we charge {fmt(block.servicePrice.sellCredits)} credit{block.servicePrice.sellCredits === 1 ? "" : "s"}</>}
            {block.servicePrice.margin != null && <> · margin {block.servicePrice.margin}%</>}
          </p>
          {block.otherActions.length > 0 && <p className="mt-0.5">Also provides: {block.otherActions.join(" · ")}</p>}
        </div>
      )}

      <div className="p-4">
        {block.accounts.length > 0 && (
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-ink-soft">Fallback — account order</p>
        )}
        <div className="space-y-3">
          {block.accounts.map((a) => (
            <AccountRow key={a.accountKey} account={a} spec={spec} stackCount={block.accounts.length} onChanged={onChanged} />
          ))}
        </div>

        {stackingBanned ? (
          <p className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 ring-1 ring-amber-200">
            {block.multiAccountNote || `${name}'s terms do not allow more than one account — stacking is off for this vendor.`}
          </p>
        ) : adding ? (
          <div className="mt-3">
            <AddAccountForm block={block} spec={spec} usedKeyRefs={usedKeyRefs}
              onClose={() => setAdding(false)} onDone={() => { setAdding(false); onChanged(); }} />
          </div>
        ) : block.accounts.length === 0 ? (
          <button onClick={() => setAdding(true)}
            className="mt-1 flex w-full items-center justify-center rounded-xl border border-dashed border-line bg-cream/50 px-4 py-5 text-sm font-semibold text-ink-soft hover:bg-cream">
            + Add account — no {name} account yet
          </button>
        ) : (
          <button onClick={() => setAdding(true)} className="mt-3 text-xs font-semibold text-accent hover:underline">
            + Add account
          </button>
        )}
        {plain && block.accounts.length === 0 && <p className="mt-2 text-xs text-ink-soft">No accounts.</p>}
      </div>
    </section>
  );
}

// ------------------------------------------------------------ action section
function ActionSection({
  section, specs, usedKeyRefs, onChanged,
}: {
  section: ActionSectionView;
  specs: Map<string, SupportedVendorView>;
  usedKeyRefs: string[];
  onChanged: () => void;
}) {
  const { push } = useToasts();
  const [addingVendor, setAddingVendor] = useState(false);
  const [busyVendor, setBusyVendor] = useState("");
  async function addVendor(vendor: string) {
    setBusyVendor(vendor);
    const { ok, data } = await chainsApi({ actionKey: section.actionKey, op: "add", vendor });
    setBusyVendor("");
    if (ok) { push(`${vendor} added as a trial step`, "It serves samples and internal runs until marked confirmed"); setAddingVendor(false); onChanged(); }
    else push("Vendor not added", data?.error ?? "The chain is unchanged");
  }
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-semibold">{section.label}</h2>
        {section.sellable
          ? <span className="rounded-full bg-cream px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-line">We charge {fmt(section.sellCredits ?? 0)} credit{(section.sellCredits ?? 0) === 1 ? "" : "s"} per row</span>
          : <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-semibold text-red-900">Not sellable</span>}
        {section.activity.queued > 0 && (
          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">{section.activity.queued} queued</span>
        )}
        {section.activity.running > 0 && (
          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-900">{section.activity.running} running</span>
        )}
        {section.editable && section.candidates.length > 0 && (
          <button onClick={() => setAddingVendor((s) => !s)} className="ml-auto rounded-full bg-white px-3 py-1.5 text-xs font-semibold ring-1 ring-line hover:bg-cream-dark/60">
            {addingVendor ? "Close" : "Add vendor"}
          </button>
        )}
      </div>
      {addingVendor && (
        <div className="mt-3 rounded-2xl border border-line bg-cream/60 p-4">
          <p className="text-xs text-ink-soft">
            Vendors with a router connection and a tracked price for {section.label.toLowerCase()} that are not
            in this chain yet. A new vendor joins as a <span className="font-semibold text-ink">trial</span> step
            at the end of the chain: it serves samples and internal runs only, until a live smoke test on our
            segment earns Mark confirmed.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {section.candidates.map((c) => (
              <button key={c.vendor} disabled={busyVendor === c.vendor} onClick={() => addVendor(c.vendor)}
                className="rounded-xl bg-white px-3 py-2 text-left ring-1 ring-line hover:bg-cream disabled:opacity-50">
                <span className="block text-sm font-semibold">{c.vendor}</span>
                <span className="block text-[11px] text-ink-soft">{c.does}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {section.steps.length > 0 ? (
        <>
          <p className="mb-2 mt-3 text-[11px] font-semibold uppercase tracking-wide text-ink-soft">Routing — vendor order</p>
          <div className="space-y-3">
            {section.steps.map((block, i) => (
              <VendorBlock key={`${block.vendor}-${i}`} block={block} spec={specs.get(block.vendor)}
                usedKeyRefs={usedKeyRefs} stepIndex={i} stepCount={section.steps.length}
                actionKey={section.actionKey} editable={section.editable} onChanged={onChanged} />
            ))}
          </div>
        </>
      ) : (
        <p className="mt-2 rounded-2xl border border-line bg-white px-4 py-3 text-sm text-ink-soft">
          No routing chain — the router refuses {section.label.toLowerCase()} jobs, so nothing can be sold or
          spent here. A licensed route has to exist before this action opens.
        </p>
      )}
    </div>
  );
}

// ------------------------------------------------------------ outcome section
function OutcomeSection({ section }: { section: OutcomeSectionView }) {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-semibold">{section.label}</h2>
        <span className="rounded-full bg-cream px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-line">
          We charge {fmt(section.sellCredits)} credits · charged only when the meeting is held
        </span>
        <span className="rounded-full bg-cream px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-line">Outcome suppliers — fulfilled by people, no API</span>
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        {section.suppliers.map((s) => (
          <section key={s.vendor} className="rounded-2xl border border-line bg-white p-4">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold">{s.vendor}</h3>
              {s.pipelineStatus && <span className="rounded-full bg-cream px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-line">{s.pipelineStatus}</span>}
            </div>
            {s.markets && <p className="mt-0.5 text-xs text-ink-soft">{s.markets}</p>}
            <div className="mt-2 space-y-1 text-xs text-ink-soft">
              {s.prices.map((p) => (
                <p key={p.service}>
                  <span className="font-semibold text-ink">{p.service}:</span>{" "}
                  {p.price != null ? <>supplier cost {p.costCredits != null ? `≈${fmt(p.costCredits)} credits` : "—"} ({p.currency === "USD" ? "$" : ""}{p.price}{p.currency !== "USD" ? ` ${p.currency}` : ""} · tracked {p.sourceDateLabel})</> : "price not published"}
                  {p.margin != null && <> · margin at our price {p.margin}%</>}
                </p>
              ))}
              {s.guaranteeTerms && <p><span className="font-semibold text-ink">Guarantee:</span> {s.guaranteeTerms}</p>}
              {s.billingTrigger && <p><span className="font-semibold text-ink">They bill:</span> {s.billingTrigger}</p>}
            </div>
          </section>
        ))}
      </div>
      {section.suppliers.length === 0 && (
        <p className="mt-2 text-sm text-ink-soft">No tracked suppliers for this outcome yet.</p>
      )}
    </div>
  );
}

// --------------------------------------------------------------------- root
export default function AdminVendors({
  sections, notRouted, outcomeSections, supportedVendors, usedKeyRefs,
}: {
  sections: ActionSectionView[];
  notRouted: VendorBlockView[];
  outcomeSections: OutcomeSectionView[];
  supportedVendors: SupportedVendorView[];
  usedKeyRefs: string[];
}) {
  const router = useRouter();
  const specs = new Map(supportedVendors.map((v) => [v.vendor, v]));
  const refresh = () => router.refresh();
  return (
    <div className="space-y-10">
      {sections.map((s) => (
        <ActionSection key={s.actionKey} section={s} specs={specs} usedKeyRefs={usedKeyRefs} onChanged={refresh} />
      ))}
      {outcomeSections.map((s) => (
        <OutcomeSection key={s.actionKey} section={s} />
      ))}
      {notRouted.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold">Not routed</h2>
          <p className="mb-3 mt-1 text-sm text-ink-soft">Accounts whose vendor sits in no chain — the router never spends them.</p>
          <div className="space-y-3">
            {notRouted.map((block) => (
              <VendorBlock key={block.vendor} block={block} spec={specs.get(block.vendor)}
                usedKeyRefs={usedKeyRefs} plain onChanged={refresh} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
