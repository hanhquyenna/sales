import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { CHAINS, type ChainStep } from "@/lib/router/chains";
import { getAllChainSteps, getChainSteps, setChainSteps, validateChainSteps } from "@/lib/router/chain-store";
import type { RouterActionKey } from "@/lib/router/types";

// Admin editing of the routing chains (AUD-249 amendment): the
// ActionChain table this writes is the same table the engine reads
// (via the worker claim), so what Admin shows is what runs — there
// is no second config (this closes the AUD-251 divergence by
// construction; the old /admin/waterfalls page is gone).
//
// Ops: move (Routing order between vendors), add (a registry vendor
// joins as a TRIAL step — §H: claimed-only until a smoke test earns
// "Mark confirmed"), remove, confirm. Structural rules live in
// chain-store.validateChainSteps (keyless step stays last; trial
// steps stay behind confirmed ones). find_mobile stays chain-less:
// making it sellable is a pricing/licence decision, not an admin
// click, so mutations for it are refused.

const EDITABLE = new Set(Object.keys(CHAINS).filter((k) => (CHAINS[k as RouterActionKey] ?? []).length > 0));

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const chains = await getAllChainSteps();
  return NextResponse.json({ chains });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  const actionKey = String(body?.actionKey ?? "") as RouterActionKey;
  if (!EDITABLE.has(actionKey)) {
    return NextResponse.json({ error: "This action has no editable chain" }, { status: 400 });
  }
  const steps = await getChainSteps(actionKey);
  const vendor = String(body?.vendor ?? "");
  const idx = steps.findIndex((s) => s.vendor === vendor && !s.asyncOnly);
  let next: ChainStep[] = steps;

  if (body?.op === "move") {
    if (idx === -1) return NextResponse.json({ error: "vendor not in chain" }, { status: 404 });
    const swapIdx = body.dir === "up" ? idx - 1 : body.dir === "down" ? idx + 1 : -1;
    if (swapIdx < 0 || swapIdx >= steps.length || steps[swapIdx].asyncOnly) {
      return NextResponse.json({ ok: true, unchanged: true, steps });
    }
    next = [...steps];
    [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
  } else if (body?.op === "add") {
    if (!vendor) return NextResponse.json({ error: "vendor required" }, { status: 400 });
    if (steps.some((s) => s.vendor === vendor)) {
      return NextResponse.json({ error: "vendor already in chain" }, { status: 409 });
    }
    // Trial step: lands behind every confirmed step and ahead of the
    // keyless last resort; pool "any" (free first, then paid).
    const trial: ChainStep = { vendor, pool: "any", confirmed: false };
    const asyncStep = steps.find((s) => s.asyncOnly);
    next = [...steps.filter((s) => !s.asyncOnly), trial, ...(asyncStep ? [asyncStep] : [])];
  } else if (body?.op === "remove") {
    if (idx === -1) return NextResponse.json({ error: "vendor not in chain" }, { status: 404 });
    next = steps.filter((_, i) => i !== idx);
  } else if (body?.op === "confirm") {
    if (idx === -1) return NextResponse.json({ error: "vendor not in chain" }, { status: 404 });
    next = steps.map((s, i) => (i === idx ? { ...s, confirmed: true } : s));
  } else {
    return NextResponse.json({ error: "unknown op" }, { status: 400 });
  }

  const err = validateChainSteps(next);
  if (err) return NextResponse.json({ error: err }, { status: 400 });
  await setChainSteps(actionKey, next);
  return NextResponse.json({ ok: true, steps: next });
}
