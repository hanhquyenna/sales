"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PLANS, fmtCredits, fmtUsd, type PlanKey } from "@/lib/pricing";
import { useToasts } from "./Toasts";

export interface BillingProfileView {
  fullName: string; country: string; address1: string; address2: string;
  city: string; state: string; zip: string;
  cardBrand: string | null; cardLast4: string | null; cardExp: string | null;
}

export interface TransactionView {
  id: string; date: string; reason: string; amount: number; balanceAfter: number;
}

const COUNTRIES = [
  "United States", "United Kingdom", "Netherlands", "Germany", "France", "Ireland",
  "Spain", "Italy", "Portugal", "Belgium", "Luxembourg", "Austria", "Switzerland",
  "Denmark", "Sweden", "Norway", "Finland", "Poland", "Czechia", "Canada", "Mexico",
  "Brazil", "Australia", "New Zealand", "India", "Singapore", "Japan", "South Korea",
  "United Arab Emirates", "South Africa", "Vietnam", "Indonesia", "Philippines",
  "Thailand", "Malaysia", "Hong Kong", "Taiwan", "Israel", "Turkey", "Greece",
  "Romania", "Hungary", "Croatia", "Estonia", "Latvia", "Lithuania", "Slovakia",
  "Slovenia", "Bulgaria", "Iceland", "Malta", "Cyprus", "Other",
];

const inputCls = "mt-1.5 h-8 w-full rounded-md border border-line bg-white px-2.5 text-sm outline-none focus:border-[#b9b7b0] dark:border-[#3a3a38] dark:bg-[#1a1a19]";
const labelCls = "text-sm font-semibold";

export default function BillingClient(props: {
  planName: string;
  monthlyCredits: number;
  monthlyActions: number;
  billingEmail: string;
  profile: BillingProfileView;
  nextPaymentAmount: number;
  nextPaymentDate: string;
  transactions: TransactionView[];
}) {
  const router = useRouter();
  const { push } = useToasts();
  const [menu, setMenu] = useState<"plan" | "edit" | null>(null);
  const [dialog, setDialog] = useState<"info" | "card" | "cancel" | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    fullName: props.profile.fullName, country: props.profile.country,
    address1: props.profile.address1, address2: props.profile.address2,
    city: props.profile.city, state: props.profile.state, zip: props.profile.zip,
  });
  const [card, setCard] = useState({ number: "", exp: "", cvc: "", name: "" });

  const hasCard = Boolean(props.profile.cardLast4);
  const paid = props.planName !== "Free";
  // Compact-summary token match: the summary below is not a full plan
  // card, but its plan chip colour comes from the same shared PLANS
  // source as PlanCard, and its body uses the card's cream + radius.
  const planBandHex = PLANS[props.planName as PlanKey]?.bandHex ?? "#3F58F0";

  async function saveInfo() {
    setSaving(true);
    const res = await fetch("/api/settings/billing", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "billing-info", ...form }),
    });
    const data = await res.json().catch(() => ({}));
    setSaving(false);
    if (res.ok) { push("Billing information saved", ""); setDialog(null); router.refresh(); }
    else push("Could not save", data.error ?? "");
  }

  async function saveCard() {
    setSaving(true);
    const res = await fetch("/api/settings/billing", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "payment-method", cardNumber: card.number, cardExp: card.exp, cardCvc: card.cvc }),
    });
    const data = await res.json().catch(() => ({}));
    setSaving(false);
    if (res.ok) { push("Payment method saved", "Only the brand and last four digits are stored. No charge was made."); setDialog(null); setCard({ number: "", exp: "", cvc: "", name: "" }); router.refresh(); }
    else push("Could not save", data.error ?? "");
  }

  async function cancelPlan() {
    setSaving(true);
    const res = await fetch("/api/settings/billing/plan", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan: "Free", period: "monthly" }),
    });
    setSaving(false);
    if (res.ok) { push("Plan cancelled", "Your workspace is back on the Free plan."); setDialog(null); router.refresh(); }
    else push("Could not cancel", "");
  }

  const fmtDate = (iso: string) =>
    new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

  return (
    <div>
      <h1 className="text-[22px] font-semibold leading-tight">Plan &amp; billing</h1>

      <div className="mt-6 flex flex-wrap items-center gap-2.5">
        <span className="text-base font-semibold">Plan</span>
        <span className="rounded-md px-2 py-0.5 text-[13px] font-medium text-white" style={{ background: planBandHex }}>{props.planName}</span>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <Link href="/app/usage" className="rounded-lg border border-line bg-white px-3.5 py-1.5 text-sm font-medium hover:bg-cream dark:border-[#3a3a38] dark:bg-[#2c2c2b] dark:hover:bg-[#3a3a38]">
            Buy more credits
          </Link>
          <Link href="/app/settings/credit-usage" className="rounded-lg border border-line bg-white px-3.5 py-1.5 text-sm font-medium hover:bg-cream dark:border-[#3a3a38] dark:bg-[#2c2c2b] dark:hover:bg-[#3a3a38]">
            See usage
          </Link>
          <div className="relative">
            <button
              onClick={() => setMenu(menu === "plan" ? null : "plan")}
              className="flex items-center gap-1.5 rounded-lg border border-line bg-white px-3.5 py-1.5 text-sm font-medium hover:bg-cream dark:border-[#3a3a38] dark:bg-[#2c2c2b] dark:hover:bg-[#3a3a38]"
            >
              Plan options
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M3 4.5 6 7.5 9 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
            </button>
            {menu === "plan" && (
              <div className="animate-pop absolute right-0 top-full z-30 mt-1 w-48 rounded-xl bg-white p-1 shadow-lg ring-1 ring-line dark:bg-[#2c2c2b] dark:ring-[#3a3a38]">
                <Link href="/app/settings/billing/plan-selector" className="block rounded-lg px-2.5 py-1.5 text-sm hover:bg-cream dark:hover:bg-[#3a3a38]">
                  {paid ? "Change plan" : "Upgrade"}
                </Link>
                {paid && (
                  <button onClick={() => { setMenu(null); setDialog("cancel"); }} className="block w-full rounded-lg px-2.5 py-1.5 text-left text-sm text-red-700 hover:bg-cream dark:text-[#f28b82] dark:hover:bg-[#3a3a38]">
                    Cancel plan
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-4 rounded-[24px] bg-white px-5 py-4 ring-1 ring-line sm:grid-cols-3 dark:bg-[#222221] dark:ring-[#2c2c2b]">
        <div>
          <div className="text-[13px] text-ink-soft">Pricing</div>
          <div className="mt-1 flex items-center gap-1.5 text-sm font-medium">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" className="text-ink-soft" aria-hidden><path d="M3.5 12.5v-9h9L21 12l-8.5 8.5-9-8Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /><circle cx="8" cy="8" r="1.6" fill="currentColor" /></svg>
            {props.planName}
          </div>
        </div>
        <div>
          <div className="text-[13px] text-ink-soft">Monthly credits</div>
          <div className="mt-1 flex items-center gap-1.5 text-sm font-medium">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" className="text-ink-soft" aria-hidden><circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="2" /><circle cx="12" cy="12" r="3.5" stroke="currentColor" strokeWidth="2" /></svg>
            {fmtCredits(props.monthlyCredits)} / month
          </div>
        </div>
        <div>
          <div className="text-[13px] text-ink-soft">Monthly actions</div>
          <div className="mt-1 flex items-center gap-1.5 text-sm font-medium">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" className="text-ink-soft" aria-hidden><path d="M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4L12 3Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>
            {props.monthlyActions.toLocaleString("en-US")} / month
          </div>
        </div>
      </div>

      <div className="mt-8 flex items-center justify-between">
        <h2 className="text-base font-semibold">Payment method</h2>
        <div className="relative">
          <button
            onClick={() => setMenu(menu === "edit" ? null : "edit")}
            className="flex items-center gap-1.5 rounded-lg border border-line bg-white px-3.5 py-1.5 text-sm font-medium hover:bg-cream dark:border-[#3a3a38] dark:bg-[#2c2c2b] dark:hover:bg-[#3a3a38]"
          >
            Edit
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M3 4.5 6 7.5 9 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
          </button>
          {menu === "edit" && (
            <div className="animate-pop absolute right-0 top-full z-30 mt-1 w-52 rounded-xl bg-white p-1 shadow-lg ring-1 ring-line dark:bg-[#2c2c2b] dark:ring-[#3a3a38]">
              <button onClick={() => { setMenu(null); setDialog("info"); }} className="block w-full rounded-lg px-2.5 py-1.5 text-left text-sm hover:bg-cream dark:hover:bg-[#3a3a38]">Edit billing info...</button>
              <button onClick={() => { setMenu(null); setDialog("card"); }} className="block w-full rounded-lg px-2.5 py-1.5 text-left text-sm hover:bg-cream dark:hover:bg-[#3a3a38]">Edit payment method...</button>
            </div>
          )}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-4 rounded-2xl border border-line bg-white px-5 py-4 sm:grid-cols-3 dark:border-[#2c2c2b] dark:bg-[#222221]">
        <div>
          <div className="text-[13px] text-ink-soft">Billing info</div>
          <div className="mt-1 break-words text-sm font-medium">{props.billingEmail}</div>
        </div>
        <div>
          <div className="text-[13px] text-ink-soft">Payment info</div>
          <div className="mt-1 text-sm font-medium">
            {hasCard ? `${props.profile.cardBrand} •••• ${props.profile.cardLast4}` : "-"}
          </div>
          {!hasCard && <div className="mt-0.5 text-[13px] text-ink-soft">No payment method</div>}
        </div>
        <div>
          <div className="text-[13px] text-ink-soft">Next payment</div>
          <div className="mt-1 text-sm font-semibold">
            {fmtUsd(props.nextPaymentAmount)} <span className="font-medium">on {props.nextPaymentDate}</span>
          </div>
        </div>
      </div>

      <button
        onClick={() => setHistoryOpen(!historyOpen)}
        className="mt-8 flex items-center gap-2 text-base font-semibold"
        aria-expanded={historyOpen}
      >
        Transaction history
        <svg width="14" height="14" viewBox="0 0 12 12" fill="none" className={historyOpen ? "rotate-90 transition-transform" : "transition-transform"}>
          <path d="M4.5 3 7.5 6 4.5 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>
      {historyOpen && (
        <div className="mt-3 overflow-hidden rounded-2xl border border-line bg-white dark:border-[#2c2c2b] dark:bg-[#222221]">
          {props.transactions.length === 0 ? (
            <p className="px-5 py-6 text-sm text-ink-soft">No transactions yet.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-[13px] text-ink-soft">
                  <th className="px-5 py-2.5 font-medium">Date</th>
                  <th className="px-5 py-2.5 font-medium">Description</th>
                  <th className="px-5 py-2.5 text-right font-medium">Amount</th>
                  <th className="px-5 py-2.5 text-right font-medium">Balance</th>
                </tr>
              </thead>
              <tbody>
                {props.transactions.map((t) => (
                  <tr key={t.id} className="border-b border-line/60 last:border-0">
                    <td className="px-5 py-2.5 text-ink-soft">{fmtDate(t.date)}</td>
                    <td className="px-5 py-2.5">{t.reason}</td>
                    <td className={`px-5 py-2.5 text-right font-medium ${t.amount < 0 ? "" : "text-accent"}`}>
                      {t.amount > 0 ? "+" : ""}{fmtCredits(t.amount)}
                    </td>
                    <td className="px-5 py-2.5 text-right text-ink-soft">{fmtCredits(t.balanceAfter)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {dialog === "info" && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-ink/40 pt-[10vh]" onClick={() => setDialog(null)}>
          <div className="animate-pop w-[min(560px,92vw)] rounded-2xl bg-white p-6 shadow-xl dark:bg-[#222221]" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Update billing information</h2>
              <button onClick={() => setDialog(null)} className="rounded-md px-2 py-1 text-ink-soft hover:bg-cream" aria-label="Close">✕</button>
            </div>
            <p className="mt-2 text-sm text-ink-soft">We use your shipping address to determine sales tax at checkout.</p>
            <div className="mt-4 grid grid-cols-2 gap-4">
              <label className="col-span-2 block"><span className={labelCls}>Full name</span>
                <input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className={inputCls} /></label>
              <label className="col-span-2 block"><span className={labelCls}>Country</span>
                <select value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className={inputCls}>
                  <option value="">Select a country</option>
                  {COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select></label>
              <label className="col-span-2 block"><span className={labelCls}>Address line 1</span>
                <input value={form.address1} onChange={(e) => setForm({ ...form, address1: e.target.value })} className={inputCls} /></label>
              <label className="col-span-2 block"><span className={labelCls}>Address line 2 (optional)</span>
                <input value={form.address2} onChange={(e) => setForm({ ...form, address2: e.target.value })} className={inputCls} /></label>
              <label className="block"><span className={labelCls}>City</span>
                <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className={inputCls} /></label>
              <label className="block"><span className={labelCls}>State/Province</span>
                <input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className={inputCls} /></label>
              <label className="block"><span className={labelCls}>ZIP/Postal code</span>
                <input value={form.zip} onChange={(e) => setForm({ ...form, zip: e.target.value })} className={inputCls} /></label>
            </div>
            <div className="mt-6 flex justify-end">
              <button onClick={saveInfo} disabled={saving} className="btn-app btn-app-primary">
                {saving ? "Saving…" : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {dialog === "card" && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-ink/40 pt-[10vh]" onClick={() => setDialog(null)}>
          <div className="animate-pop w-[min(480px,92vw)] rounded-2xl bg-white p-6 shadow-xl dark:bg-[#222221]" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Update payment method</h2>
              <button onClick={() => setDialog(null)} className="rounded-md px-2 py-1 text-ink-soft hover:bg-cream" aria-label="Close">✕</button>
            </div>
            <div className="mt-3 rounded-xl bg-[#fdf6e0] px-4 py-3 text-[13px] leading-relaxed text-ink">
              Card payments are not processed yet. Saving a card here stores only its brand and
              last four digits for display. Nothing is charged.
            </div>
            <div className="mt-4 space-y-4">
              <label className="block"><span className={labelCls}>Card number</span>
                <input inputMode="numeric" autoComplete="off" placeholder="1234 5678 9012 3456" value={card.number}
                  onChange={(e) => setCard({ ...card, number: e.target.value })} className={inputCls} /></label>
              <div className="grid grid-cols-2 gap-4">
                <label className="block"><span className={labelCls}>Expiry</span>
                  <input placeholder="MM/YY" autoComplete="off" value={card.exp}
                    onChange={(e) => setCard({ ...card, exp: e.target.value })} className={inputCls} /></label>
                <label className="block"><span className={labelCls}>Security code</span>
                  <input inputMode="numeric" autoComplete="off" placeholder="CVC" value={card.cvc}
                    onChange={(e) => setCard({ ...card, cvc: e.target.value })} className={inputCls} /></label>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button onClick={() => setDialog(null)} className="rounded-lg border border-line bg-white px-4 py-2 text-sm font-medium hover:bg-cream dark:border-[#3a3a38] dark:bg-[#2c2c2b] dark:hover:bg-[#3a3a38]">Cancel</button>
              <button onClick={saveCard} disabled={saving} className="btn-app btn-app-primary">
                {saving ? "Saving…" : "Save payment method"}
              </button>
            </div>
          </div>
        </div>
      )}

      {dialog === "cancel" && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-ink/40 pt-[14vh]" onClick={() => setDialog(null)}>
          <div className="animate-pop w-[min(440px,92vw)] rounded-2xl bg-white p-6 shadow-xl dark:bg-[#222221]" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <h2 className="text-lg font-semibold">Cancel your {props.planName} plan?</h2>
            <p className="mt-2 text-sm text-ink-soft">
              Your workspace returns to the Free plan. Credits already in your balance stay in
              your balance. No refund is due, because no charge has ever been taken.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button onClick={() => setDialog(null)} className="rounded-lg border border-line bg-white px-4 py-2 text-sm font-medium hover:bg-cream dark:border-[#3a3a38] dark:bg-[#2c2c2b] dark:hover:bg-[#3a3a38]">Keep plan</button>
              <button onClick={cancelPlan} disabled={saving} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">
                {saving ? "Cancelling…" : "Cancel plan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
