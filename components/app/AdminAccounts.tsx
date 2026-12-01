"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToasts } from "./Toasts";

// Live configuration — ACCOUNT level, 9Router-style cards (30 Nov 2026).
// One card per vendor ACCOUNT (a vendor can have several): status at a
// glance, a large quota bar, and the balance written out in BOTH the
// vendor's native units and BeeBlast credits — with the conversion rate
// printed on the card, so how a balance becomes our credits is never
// hidden math. Balances are stored native and converted with the
// tracked per-unit price (nativeToUsd ÷ $0.10 per BeeBlast credit).
//
// Keys: an account stores only the NAME of its key in the Mac 2 key
// file (apiKeyRef). The key value lives in ~/quarry-keys/.env on Mac 2
// and is read by the worker in place — it never reaches this page, the
// API, or the database.
//
// Honest states only: an account with no recorded balance says so
// ("Not synced yet") — never an invented number. There is deliberately
// no "Sync now" / "Test connection" button: no vendor balance-sync or
// ping endpoint exists in the router design yet, so balances update
// through "Record balance" (copied from the vendor dashboard, the
// recordSyncedBalance path) and the router's own local decrements.

export interface AccountCapacityView {
  actionKey: string;
  label: string;
  short: string; // plural noun for chips, e.g. "email finds"
  paid: number | null;
  free: number | null;
  unlimited: boolean;
}

export interface AdminAccountView {
  accountKey: string;
  vendor: string;
  label: string;
  enabled: boolean;
  connectionType: string; // api_key | oauth | session
  apiKeyRef: string | null;
  // Session accounts (§L): every value below comes from a worker
  // session report — sessionState "" means no check has ever landed.
  sessionRef: string | null;
  sessionState: string; // "" | alive | expired | unreachable
  sessionDetail: string;
  sessionCheckedLabel: string | null;
  status: string; // connected | not_configured | disabled | stale
  statusReason: string;
  balanceUnit: string;
  unitSingular: string;
  balanceNative: number | null;
  freeBalanceNative: number | null;
  baselineNative: number | null;
  freeBaselineNative: number | null;
  paidOurCredits: number | null;
  freeOurCredits: number | null;
  paidBaselineOurCredits: number | null;
  freeBaselineOurCredits: number | null;
  paidBarPct: number | null;
  freeBarPct: number | null;
  creditsPerNative: number | null; // BeeBlast credits per 1 native unit
  usdPerNative: number | null; // tracked USD price of 1 native unit
  lastSyncedLabel: string | null;
  syncSource: string;
  stale: boolean;
  badResults: number;
  freeResetsLabel: string | null;
  capacities: AccountCapacityView[];
}

export interface SupportedVendorView {
  vendor: string;
  does: string;
  connectionType: string; // api_key | session
  defaultLabel: string;
  defaultKeyRef: string | null;
  balanceUnit: string;
  unitSingular: string;
  nativeToUsd: number | null;
  creditsPerNative: number | null;
  actions: Array<{ actionKey: string; short: string; priceUsd: number }>;
}

function fmt(n: number): string {
  return n.toLocaleString("en-GB", { maximumFractionDigits: 2 });
}

function fmtInt(n: number): string {
  return Math.floor(n).toLocaleString("en-GB");
}

// Conversion rates are small (0.00119–2.8): print 3 significant
// digits so the shown rate is the real tracked rate, not a rounded one.
function fmtRate(n: number): string {
  return parseFloat(n.toPrecision(3)).toLocaleString("en-GB", { maximumFractionDigits: 5 });
}

function toCredits(native: number, rate: number | null): number | null {
  return rate != null ? Math.round(native * rate * 100) / 100 : null;
}

function pill(a: AdminAccountView): { text: string; cls: string } {
  if (a.status === "disabled" || !a.enabled) return { text: "Disabled", cls: "bg-red-100 text-red-800 ring-red-200" };
  if (a.status === "not_configured") return { text: "Not configured", cls: "bg-cream-dark text-ink-soft ring-line" };
  if (a.status === "stale" || a.stale) return { text: "Stale", cls: "bg-amber-100 text-amber-800 ring-amber-200" };
  return { text: "Connected", cls: "bg-emerald-100 text-emerald-800 ring-emerald-200" };
}

async function api(method: string, body: Record<string, unknown>): Promise<{ ok: boolean; data: any }> {
  const res = await fetch("/api/admin/vendors", {
    method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  return { ok: res.ok, data: await res.json().catch(() => ({})) };
}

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

// ------------------------------------------------------- record balance
function RecordBalancePanel({ account, onDone }: { account: AdminAccountView; onDone: () => void }) {
  const { push } = useToasts();
  const [paid, setPaid] = useState(account.balanceNative != null ? String(account.balanceNative) : "");
  const [free, setFree] = useState(account.freeBalanceNative != null ? String(account.freeBalanceNative) : "");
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
    if (body.balanceNative === undefined && body.freeBalanceNative === undefined) {
      setError("Enter a paid or free balance first."); return;
    }
    setBusy(true);
    const { ok } = await api("PATCH", body);
    setBusy(false);
    if (ok) { push("Balance recorded", `${account.label}: the bar now reads from these numbers`); onDone(); }
    else push("Update failed", "The balance was not saved");
  }

  const inputCls = "h-9 w-full rounded-lg border border-line bg-white px-3 text-sm outline-none focus:border-[#b9b7b0]";
  return (
    <div className="mt-4 rounded-xl bg-cream p-4">
      <div className="text-sm font-semibold">Record balance from the vendor dashboard</div>
      <p className="mt-0.5 text-xs text-ink-soft">
        Copy the numbers from {account.vendor}&apos;s dashboard. Recording sets the bar&apos;s total to the same
        numbers and stamps the sync time. Leave a field empty to keep its current value.
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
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

// ------------------------------------------------------------ account card
function AccountCard({ account }: { account: AdminAccountView }) {
  if (account.connectionType === "session") return <SessionAccountCard account={account} />;
  return <ApiKeyAccountCard account={account} />;
}

// Session account card (§L): shows ONLY what worker session reports
// have actually said — session liveness, when it was last checked,
// and the credits the vendor reported at that check. Before the first
// report the card says exactly that ("Waiting for first check"); it
// never renders a status nobody measured (AUD-249 no-dead-text rule).
// There is no "Record balance" here: a session's numbers come from
// the worker's checks, not from typing.
function sessionPill(a: AdminAccountView): { text: string; cls: string } {
  if (!a.enabled) return { text: "Disabled", cls: "bg-red-100 text-red-800 ring-red-200" };
  switch (a.sessionState) {
    case "alive": return { text: "Session alive", cls: "bg-emerald-100 text-emerald-800 ring-emerald-200" };
    case "expired": return { text: "Session expired", cls: "bg-red-100 text-red-800 ring-red-200" };
    case "unreachable": return { text: "Session unreachable", cls: "bg-amber-100 text-amber-800 ring-amber-200" };
    default: return { text: "Waiting for first check", cls: "bg-cream-dark text-ink-soft ring-line" };
  }
}

function SessionAccountCard({ account }: { account: AdminAccountView }) {
  const router = useRouter();
  const { push } = useToasts();
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [busy, setBusy] = useState(false);
  const p = sessionPill(account);
  const unit = account.balanceUnit || "credits";

  async function toggleEnabled() {
    setBusy(true);
    const { ok } = await api("PATCH", { accountKey: account.accountKey, enabled: !account.enabled });
    setBusy(false);
    if (ok) { push(account.enabled ? "Account disabled" : "Account enabled", account.label); router.refresh(); }
    else push("Update failed", "");
  }

  async function remove() {
    setBusy(true);
    const { ok } = await api("DELETE", { accountKey: account.accountKey });
    setBusy(false);
    if (ok) { push("Account removed", account.label); router.refresh(); }
    else push("Remove failed", "");
  }

  const btnCls = "rounded-full bg-white px-3 py-1.5 text-xs font-semibold ring-1 ring-line hover:bg-cream-dark/60 disabled:opacity-50";

  return (
    <div className="flex flex-col rounded-2xl bg-white p-5 ring-1 ring-line">
      <div className="flex flex-wrap items-start gap-2">
        <div className="min-w-0">
          <div className="text-[15px] font-semibold leading-snug">{account.vendor}</div>
          <div className="truncate text-xs text-ink-soft">{account.label}</div>
        </div>
        <span className={`ml-auto rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${p.cls}`}>{p.text}</span>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-soft">
        <code className="break-all rounded bg-cream px-1.5 py-0.5 ring-1 ring-line">{account.accountKey}</code>
        <span>Logged-in session{account.sessionRef ? <> · workspace <code className="break-all rounded bg-cream px-1.5 py-0.5 ring-1 ring-line">{account.sessionRef}</code></> : null}</span>
      </div>

      <div className="mt-4 flex-1">
        {account.sessionState === "" && (
          <p className="rounded-xl bg-cream px-4 py-3 text-sm text-ink-soft">
            <span className="font-semibold text-ink">Waiting for first check</span> — no worker has reported this
            session yet. The worker on Mac 2 checks it on its sync loop; the live state appears here the moment
            the first check lands.
          </p>
        )}
        {account.sessionState === "alive" && (
          account.balanceNative != null && account.paidOurCredits != null ? (
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-lg font-semibold leading-tight">
                  {fmt(account.balanceNative)} {unit} held = {fmt(account.paidOurCredits)} BeeBlast credits
                </span>
                {account.paidBaselineOurCredits != null && (
                  <span className="text-xs text-ink-soft">
                    of {fmt(account.paidBaselineOurCredits)} at last check{account.paidBarPct != null ? ` · ${Math.round(account.paidBarPct)}% left` : ""}
                  </span>
                )}
              </div>
              {account.paidBarPct != null && <div className="mt-2"><BigBar pct={account.paidBarPct} /></div>}
              <div className="mt-1.5 text-xs text-ink-soft">
                Credits held in the {account.vendor} session, read at the last check
                {account.creditsPerNative != null ? <> · 1 {account.vendor} {account.unitSingular} = {fmtRate(account.creditsPerNative)} BeeBlast credits</> : null}
              </div>
            </div>
          ) : (
            <p className="rounded-xl bg-cream px-4 py-3 text-sm text-ink-soft">
              The session is alive — {account.vendor} credits could not be read at the last check, so none are shown.
            </p>
          )
        )}
        {account.sessionState === "expired" && (
          <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-900 ring-1 ring-red-100">
            <span className="font-semibold">This session has expired.</span> Sign in to {account.vendor} again on
            Mac 2 — the checks resume on their own and the router keeps avoiding this account until one reports
            it alive.
            {account.sessionDetail ? <span className="mt-1 block text-xs text-red-800">{account.sessionDetail}</span> : null}
          </p>
        )}
        {account.sessionState === "unreachable" && (
          <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-100">
            <span className="font-semibold">The worker could not check this session.</span> Its state is unknown —
            not alive, not expired — until a check gets through.
            {account.sessionDetail ? <span className="mt-1 block text-xs text-amber-800">{account.sessionDetail}</span> : null}
          </p>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-line pt-3 text-xs text-ink-soft">
        <span>{account.sessionCheckedLabel ? <>Last checked {account.sessionCheckedLabel} · by the worker</> : "Never checked"}</span>
        <span className="ml-auto flex flex-wrap items-center gap-1.5">
          {confirmRemove ? (
            <>
              <span className="font-medium text-ink">Remove this account?</span>
              <button onClick={remove} disabled={busy} className="rounded-full bg-red-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">Remove</button>
              <button onClick={() => setConfirmRemove(false)} className={btnCls}>Cancel</button>
            </>
          ) : (
            <>
              <button onClick={toggleEnabled} disabled={busy} className={btnCls}>{account.enabled ? "Disable" : "Enable"}</button>
              <button onClick={() => setConfirmRemove(true)} className={`${btnCls} text-red-700`}>Remove</button>
            </>
          )}
        </span>
      </div>
    </div>
  );
}

function ApiKeyAccountCard({ account }: { account: AdminAccountView }) {
  const router = useRouter();
  const { push } = useToasts();
  const [recordOpen, setRecordOpen] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [busy, setBusy] = useState(false);
  const p = pill(account);
  const unit = account.balanceUnit || "credits";
  const isFree = account.usdPerNative == null;
  const tracked = account.balanceNative != null || account.freeBalanceNative != null;

  async function toggleEnabled() {
    setBusy(true);
    const { ok } = await api("PATCH", { accountKey: account.accountKey, enabled: !account.enabled });
    setBusy(false);
    if (ok) { push(account.enabled ? "Account disabled" : "Account enabled", account.label); router.refresh(); }
    else push("Update failed", "");
  }

  async function remove() {
    setBusy(true);
    const { ok } = await api("DELETE", { accountKey: account.accountKey });
    setBusy(false);
    if (ok) { push("Account removed", account.label); router.refresh(); }
    else push("Remove failed", "");
  }

  const btnCls = "rounded-full bg-white px-3 py-1.5 text-xs font-semibold ring-1 ring-line hover:bg-cream-dark/60 disabled:opacity-50";

  return (
    <div className="flex flex-col rounded-2xl bg-white p-5 ring-1 ring-line">
      {/* header */}
      <div className="flex flex-wrap items-start gap-2">
        <div className="min-w-0">
          <div className="text-[15px] font-semibold leading-snug">{account.vendor}</div>
          <div className="truncate text-xs text-ink-soft">{account.label}</div>
        </div>
        <span className={`ml-auto rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${p.cls}`}>{p.text}</span>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-soft">
        <code className="break-all rounded bg-cream px-1.5 py-0.5 ring-1 ring-line">{account.accountKey}</code>
        {account.apiKeyRef
          ? <span>Key: <code className="break-all rounded bg-cream px-1.5 py-0.5 ring-1 ring-line">{account.apiKeyRef}</code> in the Mac 2 key file</span>
          : <span>No key name registered</span>}
      </div>
      {account.status === "disabled" && account.statusReason && (
        <p className="mt-2 text-xs font-medium text-red-700">{account.statusReason}</p>
      )}

      {/* balance */}
      <div className="mt-4 flex-1">
        {isFree ? (
          <p className="rounded-xl bg-cream px-4 py-3 text-sm text-ink-soft">
            Free service — the router pays nothing per call, so there is no balance to track.
          </p>
        ) : !tracked ? (
          <p className="rounded-xl bg-cream px-4 py-3 text-sm text-ink-soft">
            <span className="font-semibold text-ink">Not synced yet</span> — no balance recorded. Record the balance
            from the vendor dashboard and this card will show it in BeeBlast credits.
          </p>
        ) : (
          <div className="space-y-4">
            {account.balanceNative != null && account.paidOurCredits != null ? (
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-lg font-semibold leading-tight">
                    {fmt(account.balanceNative)} {unit} = {fmt(account.paidOurCredits)} BeeBlast credits
                  </span>
                  {account.paidBaselineOurCredits != null && (
                    <span className="text-xs text-ink-soft">
                      of {fmt(account.paidBaselineOurCredits)} at last sync{account.paidBarPct != null ? ` · ${Math.round(account.paidBarPct)}% left` : ""}
                    </span>
                  )}
                </div>
                {account.paidBarPct != null && <div className="mt-2"><BigBar pct={account.paidBarPct} /></div>}
                <div className="mt-1.5 text-xs text-ink-soft">
                  Paid balance{account.baselineNative != null ? ` — ${fmt(account.balanceNative)} of ${fmt(account.baselineNative)} ${unit} left` : ""}
                </div>
              </div>
            ) : (
              <p className="text-sm text-ink-soft">Paid balance: not tracked</p>
            )}

            {account.freeBalanceNative != null && account.freeOurCredits != null ? (
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold">
                    Free pool: {fmt(account.freeBalanceNative)} {unit} = {fmt(account.freeOurCredits)} BeeBlast credits
                  </span>
                  {account.freeBaselineOurCredits != null && (
                    <span className="text-xs text-ink-soft">
                      of {fmt(account.freeBaselineOurCredits)}{account.freeBarPct != null ? ` · ${Math.round(account.freeBarPct)}% left` : ""}
                    </span>
                  )}
                </div>
                {account.freeBarPct != null && <div className="mt-1.5"><SmallBar pct={account.freeBarPct} /></div>}
                {account.freeResetsLabel && <div className="mt-1 text-xs text-ink-soft">Free pool resets {account.freeResetsLabel}</div>}
              </div>
            ) : account.balanceNative != null ? (
              <p className="text-sm text-ink-soft">Free pool: none tracked</p>
            ) : null}
          </div>
        )}

        {/* conversion — printed on the card, never hidden math */}
        {!isFree && account.creditsPerNative != null && (
          <p className="mt-3 border-t border-line pt-3 text-xs text-ink-soft">
            Conversion: <span className="font-semibold text-ink">1 {account.vendor} {account.unitSingular} = {fmtRate(account.creditsPerNative)} BeeBlast credits</span>
            {account.usdPerNative != null ? <> · tracked price ${fmtRate(account.usdPerNative)} per {account.unitSingular}, and 1 BeeBlast credit = $0.10</> : null}
          </p>
        )}

        {/* capacity */}
        {account.capacities.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {account.capacities.map((c) => {
              if (c.unlimited) {
                return <span key={c.actionKey} className="rounded-full bg-cream px-2.5 py-1 text-xs ring-1 ring-line">{c.short}: unlimited (free)</span>;
              }
              if (c.paid == null && c.free == null) return null;
              const total = (c.paid ?? 0) + (c.free ?? 0);
              const split = c.free != null && c.free > 0 && c.paid != null && c.paid > 0 ? ` (free ${fmtInt(c.free)} · paid ${fmtInt(c.paid)})` : "";
              return (
                <span key={c.actionKey} className="rounded-full bg-cream px-2.5 py-1 text-xs ring-1 ring-line" title={`${c.label} runs this account can still fund`}>
                  ≈ {fmtInt(total)} {c.short}{split}
                </span>
              );
            })}
          </div>
        )}
      </div>

      {/* footer */}
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-line pt-3 text-xs text-ink-soft">
        <span>
          {account.lastSyncedLabel
            ? <>Last synced {account.lastSyncedLabel}{account.syncSource ? ` · via ${account.syncSource === "api" ? "vendor API" : account.syncSource}` : ""}</>
            : "Never synced"}
          {(account.status === "stale" || account.stale) && account.status !== "disabled" && (
            <span className="font-medium text-amber-700"> · Stale — record a fresh balance before a large run</span>
          )}
        </span>
        {account.badResults > 0 && <span className="text-amber-700">{account.badResults} bad result{account.badResults === 1 ? "" : "s"} returned</span>}
        <span className="ml-auto flex flex-wrap items-center gap-1.5">
          {confirmRemove ? (
            <>
              <span className="font-medium text-ink">Remove this account?</span>
              <button onClick={remove} disabled={busy} className="rounded-full bg-red-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">Remove</button>
              <button onClick={() => setConfirmRemove(false)} className={btnCls}>Cancel</button>
            </>
          ) : (
            <>
              {!isFree && (
                <button onClick={() => setRecordOpen(!recordOpen)} className={btnCls}>{recordOpen ? "Close" : "Record balance"}</button>
              )}
              <button onClick={toggleEnabled} disabled={busy} className={btnCls}>{account.enabled ? "Disable" : "Enable"}</button>
              <button onClick={() => setConfirmRemove(true)} className={`${btnCls} text-red-700`}>Remove</button>
            </>
          )}
        </span>
      </div>

      {recordOpen && !isFree && (
        <RecordBalancePanel account={account} onDone={() => { setRecordOpen(false); router.refresh(); }} />
      )}
    </div>
  );
}

// --------------------------------------------------------- add account
function suggestKeyRef(spec: SupportedVendorView, used: string[]): string {
  if (!spec.defaultKeyRef) return "";
  if (!used.includes(spec.defaultKeyRef)) return spec.defaultKeyRef;
  for (let n = 2; ; n++) {
    const candidate = `${spec.defaultKeyRef}_${n}`;
    if (!used.includes(candidate)) return candidate;
  }
}

interface CreatedSummary {
  spec: SupportedVendorView;
  label: string;
  accountKey: string;
  paidNative: number | null;
  freeNative: number | null;
  sessionRef: string | null;
}

function AddAccountPanel({ supportedVendors, usedKeyRefs, onClose, onCreated }: {
  supportedVendors: SupportedVendorView[];
  usedKeyRefs: string[];
  onClose: () => void;
  onCreated: (keyRef: string | null) => void;
}) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [spec, setSpec] = useState<SupportedVendorView | null>(null);
  const [label, setLabel] = useState("");
  const [keyRef, setKeyRef] = useState("");
  const [sessionRef, setSessionRef] = useState("");
  const [paid, setPaid] = useState("");
  const [free, setFree] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<CreatedSummary | null>(null);

  const paidNum = paid.trim() === "" ? null : Number(paid);
  const freeNum = free.trim() === "" ? null : Number(free);
  const paidCredits = spec && paidNum != null && Number.isFinite(paidNum) ? toCredits(paidNum, spec.creditsPerNative) : null;
  const freeCredits = spec && freeNum != null && Number.isFinite(freeNum) ? toCredits(freeNum, spec.creditsPerNative) : null;

  function pick(v: SupportedVendorView) {
    setSpec(v);
    setLabel(v.defaultLabel);
    setKeyRef(suggestKeyRef(v, usedKeyRefs));
    setSessionRef("");
    setError("");
  }

  async function connect() {
    if (!spec) return;
    const isSession = spec.connectionType === "session";
    if (!isSession) {
      if (paidNum != null && (!Number.isFinite(paidNum) || paidNum < 0)) { setError("Starting balances must be numbers of 0 or more."); return; }
      if (freeNum != null && (!Number.isFinite(freeNum) || freeNum < 0)) { setError("Starting balances must be numbers of 0 or more."); return; }
    }
    setBusy(true);
    setError("");
    const { ok, data } = await api("POST", isSession
      ? { vendor: spec.vendor, label: label.trim() || spec.defaultLabel, sessionRef: sessionRef.trim() || null }
      : {
          vendor: spec.vendor,
          label: label.trim() || spec.defaultLabel,
          apiKeyRef: keyRef.trim() || null,
          ...(paidNum != null ? { balanceNative: paidNum } : {}),
          ...(freeNum != null ? { freeBalanceNative: freeNum } : {}),
        });
    setBusy(false);
    if (!ok) { setError(data?.error ?? "The account was not created."); return; }
    setCreated({
      spec, label: label.trim() || spec.defaultLabel, accountKey: data?.account?.accountKey ?? "",
      paidNative: isSession ? null : paidNum, freeNative: isSession ? null : freeNum,
      sessionRef: isSession ? sessionRef.trim() || null : null,
    });
    onCreated(isSession ? null : keyRef.trim() || null);
    setStep(3);
  }

  function reset() {
    setStep(1); setSpec(null); setLabel(""); setKeyRef(""); setSessionRef(""); setPaid(""); setFree(""); setCreated(null); setError("");
    router.refresh();
  }

  const inputCls = "h-10 w-full rounded-lg border border-line bg-white px-3 text-sm outline-none focus:border-[#b9b7b0]";
  const unit = spec?.balanceUnit || "credits";

  return (
    <div className="rounded-2xl bg-white p-5 ring-1 ring-line">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-base font-semibold">Add a vendor account</h3>
        <span className="text-xs text-ink-soft">{step === 3 ? "Connected" : `Step ${step} of 2 — ${step === 1 ? "Vendor" : "Details"}`}</span>
      </div>

      {step === 1 && (
        <>
          <p className="mt-1 text-sm text-ink-soft">Pick the vendor this account belongs to. One vendor can have several accounts — the router treats each one as its own route stop with its own balance.</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {supportedVendors.map((v) => (
              <button key={v.vendor} onClick={() => pick(v)}
                className={`rounded-xl px-4 py-3 text-left ring-1 ${spec?.vendor === v.vendor ? "bg-emerald-50/60 ring-2 ring-accent" : "bg-white ring-line hover:bg-cream-dark/50"}`}>
                <span className="block text-sm font-semibold">{v.vendor}</span>
                {v.connectionType === "session" && (
                  <span className="mt-1 inline-block rounded-full bg-cream px-2 py-0.5 text-[11px] font-medium ring-1 ring-line">Logged-in session — no key</span>
                )}
                <span className="mt-0.5 block text-xs text-ink-soft">{v.does}</span>
              </button>
            ))}
          </div>
          <div className="mt-4 flex gap-2">
            <button onClick={() => spec && setStep(2)} disabled={!spec} className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Continue</button>
            <button onClick={onClose} className="rounded-full bg-white px-4 py-2 text-sm font-semibold ring-1 ring-line">Cancel</button>
          </div>
        </>
      )}

      {step === 2 && spec && spec.connectionType === "session" && (
        <>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-medium text-ink-soft">Account label</span>
              <input value={label} onChange={(e) => setLabel(e.target.value)} className={inputCls} />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-ink-soft">{spec.vendor} workspace ID</span>
              <input value={sessionRef} onChange={(e) => setSessionRef(e.target.value)} className={inputCls} placeholder="e.g. 1093988" />
            </label>
          </div>
          <p className="mt-2 text-xs text-ink-soft">
            There is no key to paste: this account IS the {spec.vendor} session signed in on Mac 2. Registering it
            here only names which workspace that session belongs to — the worker checks the session from Mac 2 and
            reports its state and {spec.vendor} credits to the account card. If the session expires the card says
            so; signing in again on Mac 2 is the fix, and only a person can do that.
          </p>
          {spec.creditsPerNative != null && (
            <div className="mt-4 rounded-xl bg-cream px-4 py-3">
              <p className="text-sm">
                Balances convert at the tracked rate:{" "}
                <span className="font-semibold">1 {spec.vendor} {spec.unitSingular} = {fmtRate(spec.creditsPerNative)} BeeBlast credits</span>
                <span className="text-ink-soft"> · tracked price ${fmtRate(spec.nativeToUsd ?? 0)} per {spec.unitSingular}, and 1 BeeBlast credit = $0.10. Balances appear on the card from the worker&apos;s session checks — nothing is typed in here.</span>
              </p>
            </div>
          )}
        </>
      )}

      {step === 2 && spec && spec.connectionType !== "session" && (
        <>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-medium text-ink-soft">Account label</span>
              <input value={label} onChange={(e) => setLabel(e.target.value)} className={inputCls} />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-ink-soft">Key name in the Mac 2 key file</span>
              <input value={keyRef} onChange={(e) => setKeyRef(e.target.value)} className={`${inputCls} font-mono text-[13px]`} placeholder="e.g. ICYPEAS_API_KEY_2" />
            </label>
          </div>
          <p className="mt-2 text-xs text-ink-soft">
            The key itself stays in the key file on Mac 2 (<code>~/quarry-keys/.env</code>) — this form never sees it.
            It only registers the account and the key&apos;s name; the worker on Mac 2 reads the value from that file.
            Add a line with this name to the key file if it is not there yet.
          </p>

          <div className="mt-4 rounded-xl bg-cream px-4 py-3">
            {spec.creditsPerNative != null ? (
              <p className="text-sm">
                How this account&apos;s balance becomes BeeBlast credits:{" "}
                <span className="font-semibold">1 {spec.vendor} {spec.unitSingular} = {fmtRate(spec.creditsPerNative)} BeeBlast credits</span>
                <span className="text-ink-soft"> · tracked price ${fmtRate(spec.nativeToUsd ?? 0)} per {spec.unitSingular}, and 1 BeeBlast credit = $0.10</span>
              </p>
            ) : (
              <p className="text-sm">{spec.vendor} is free — no per-call charge, so this account has no balance and no conversion.</p>
            )}
          </div>

          {spec.creditsPerNative != null && (
            <>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-ink-soft">Starting paid balance ({unit}) — optional</span>
                  <input value={paid} onChange={(e) => setPaid(e.target.value)} inputMode="decimal" className={inputCls} placeholder="Copy it from the vendor dashboard" />
                  {paidCredits != null && <span className="mt-1 block text-xs text-ink-soft">= {fmt(paidCredits)} BeeBlast credits</span>}
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-ink-soft">Starting free pool ({unit}) — optional</span>
                  <input value={free} onChange={(e) => setFree(e.target.value)} inputMode="decimal" className={inputCls} placeholder="Trial / free-tier amount, if any" />
                  {freeCredits != null && <span className="mt-1 block text-xs text-ink-soft">= {fmt(freeCredits)} BeeBlast credits</span>}
                </label>
              </div>
              <p className="mt-1.5 text-xs text-ink-soft">Leave both empty if you do not know the balance yet — the card will say “Not synced yet” until you record it.</p>
            </>
          )}

        </>
      )}

      {step === 2 && spec && (
        <>
          {error && <p className="mt-3 text-sm font-medium text-red-700">{error}</p>}
          <div className="mt-4 flex gap-2">
            <button onClick={connect} disabled={busy} className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
              {busy ? "Connecting…" : spec.connectionType === "session" ? "Register session account" : "Connect account"}
            </button>
            <button onClick={() => setStep(1)} className="rounded-full bg-white px-4 py-2 text-sm font-semibold ring-1 ring-line">Back</button>
            <button onClick={onClose} className="rounded-full bg-white px-4 py-2 text-sm font-semibold ring-1 ring-line">Cancel</button>
          </div>
        </>
      )}

      {step === 3 && created && created.spec.connectionType === "session" && (
        <>
          <p className="mt-2 text-sm">
            <span className="font-semibold text-accent-dark">✓ Session account registered</span> — {created.label}
            {created.accountKey && <> (<code className="rounded bg-cream px-1.5 py-0.5 text-xs ring-1 ring-line">{created.accountKey}</code>)</>}
            {created.sessionRef && <> · workspace {created.sessionRef}</>}
            . Its card is in the list below.
          </p>
          <div className="mt-3 rounded-xl bg-cream px-4 py-3 text-sm">
            <p className="text-ink-soft">
              Nothing is claimed about the session yet: the card honestly shows “Waiting for first check” until
              the worker on Mac 2 runs its next session check and reports whether the session is alive and how
              many {created.spec.vendor} credits it holds. If that check finds the session expired, the card
              will say so — signing in again on Mac 2 is the fix.
            </p>
          </div>
          <div className="mt-4 flex gap-2">
            <button onClick={() => { router.refresh(); onClose(); }} className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white">Done</button>
            <button onClick={reset} className="rounded-full bg-white px-4 py-2 text-sm font-semibold ring-1 ring-line">Add another</button>
          </div>
        </>
      )}

      {step === 3 && created && created.spec.connectionType !== "session" && (
        <>
          <p className="mt-2 text-sm">
            <span className="font-semibold text-accent-dark">✓ Account connected</span> — {created.label}
            {created.accountKey && <> (<code className="rounded bg-cream px-1.5 py-0.5 text-xs ring-1 ring-line">{created.accountKey}</code>)</>}
            . It is now a route stop for {created.spec.vendor}; its card is in the list below.
          </p>
          <div className="mt-3 rounded-xl bg-cream px-4 py-3 text-sm">
            {created.spec.creditsPerNative != null ? (
              <>
                <p>
                  Conversion: <span className="font-semibold">1 {created.spec.vendor} {created.spec.unitSingular} = {fmtRate(created.spec.creditsPerNative)} BeeBlast credits</span>
                  <span className="text-ink-soft"> · tracked price ${fmtRate(created.spec.nativeToUsd ?? 0)} per {created.spec.unitSingular}, and 1 BeeBlast credit = $0.10</span>
                </p>
                {created.paidNative != null || created.freeNative != null ? (
                  <>
                    {created.paidNative != null && (
                      <p className="mt-1.5">
                        Starting paid balance: <span className="font-semibold">{fmt(created.paidNative)} {unit} = {fmt(toCredits(created.paidNative, created.spec.creditsPerNative) ?? 0)} BeeBlast credits</span>
                      </p>
                    )}
                    {created.freeNative != null && (
                      <p className="mt-1.5">
                        Starting free pool: <span className="font-semibold">{fmt(created.freeNative)} {unit} = {fmt(toCredits(created.freeNative, created.spec.creditsPerNative) ?? 0)} BeeBlast credits</span>
                      </p>
                    )}
                    {(() => {
                      const totalNative = (created.paidNative ?? 0) + (created.freeNative ?? 0);
                      const totalUsd = totalNative * (created.spec.nativeToUsd ?? 0);
                      const buys = created.spec.actions
                        .map((a) => ({ short: a.short, n: Math.floor(totalUsd / a.priceUsd) }))
                        .filter((b) => b.n > 0)
                        .slice(0, 3);
                      return buys.length > 0 ? (
                        <p className="mt-1.5 text-ink-soft">That balance buys roughly: {buys.map((b) => `≈ ${fmtInt(b.n)} ${b.short}`).join(" · ")}</p>
                      ) : null;
                    })()}
                  </>
                ) : (
                  <p className="mt-1.5 text-ink-soft">
                    No starting balance recorded — the card shows “Not synced yet” until you record the balance from
                    the vendor dashboard.
                  </p>
                )}
              </>
            ) : (
              <p>{created.spec.vendor} is free — no balance or conversion applies to this account.</p>
            )}
          </div>
          <div className="mt-4 flex gap-2">
            <button onClick={() => { router.refresh(); onClose(); }} className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white">Done</button>
            <button onClick={reset} className="rounded-full bg-white px-4 py-2 text-sm font-semibold ring-1 ring-line">Add another</button>
          </div>
        </>
      )}
    </div>
  );
}

// ------------------------------------------------------------- section
export default function AdminAccounts({ accounts, supportedVendors, usedKeyRefs }: {
  accounts: AdminAccountView[];
  supportedVendors: SupportedVendorView[];
  usedKeyRefs: string[];
}) {
  const [addOpen, setAddOpen] = useState(false);
  const [extraRefs, setExtraRefs] = useState<string[]>([]);
  const connected = accounts.filter((a) => (a.connectionType === "session" ? a.enabled && a.sessionState === "alive" : pill(a).text === "Connected")).length;
  const trackedCredits = accounts.reduce((sum, a) => sum + (a.paidOurCredits ?? 0) + (a.freeOurCredits ?? 0), 0);
  const anyTracked = accounts.some((a) => a.paidOurCredits != null || a.freeOurCredits != null);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-sm text-ink-soft">
          {accounts.length} account{accounts.length === 1 ? "" : "s"} · {connected} connected
          {anyTracked && <> · ≈ {fmt(trackedCredits)} BeeBlast credits tracked across all accounts</>}
        </p>
        <button onClick={() => setAddOpen(!addOpen)} className="ml-auto rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white">
          {addOpen ? "Close" : "+ Add account"}
        </button>
      </div>

      {addOpen && (
        <div className="mt-4">
          <AddAccountPanel
            supportedVendors={supportedVendors}
            usedKeyRefs={[...usedKeyRefs, ...extraRefs]}
            onClose={() => setAddOpen(false)}
            onCreated={(ref) => { if (ref) setExtraRefs((r) => [...r, ref]); }}
          />
        </div>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {accounts.map((a) => <AccountCard key={a.accountKey} account={a} />)}
      </div>

      <p className="mt-4 text-xs text-ink-soft">
        Balances are stored in each vendor&apos;s native units and converted with the tracked per-unit price. The
        router decrements the remaining side on every call, so the bars drain immediately; a bar&apos;s total moves
        only when a balance is recorded here from the vendor dashboard. API keys are referenced by name only — the
        values live in the key file on Mac 2 and are never stored or displayed.
      </p>
    </div>
  );
}
