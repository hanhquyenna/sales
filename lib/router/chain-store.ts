import { prisma } from "../prisma";
import { CHAINS, type ChainStep } from "./chains";
import type { RouterActionKey } from "./types";

// DB-backed routing chains (AUD-249 amendment, 1 Dec 2026): the
// ActionChain table is the ONE live source for chain order. It is
// seeded from the CHAINS constant in chains.ts; the constant remains
// the seed + the fallback when no row exists, never a competing
// config. Admin edits go through setChainSteps, which enforces the
// structural rules; the engine reads chains from here (platform) or
// from the claim payload (worker).

export function parseChainSteps(raw: string | null | undefined): ChainStep[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as ChainStep[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((s) => s && typeof s.vendor === "string" && (s.pool === "free" || s.pool === "paid" || s.pool === "any"));
  } catch {
    return [];
  }
}

export async function ensureActionChains(): Promise<void> {
  for (const [actionKey, steps] of Object.entries(CHAINS)) {
    await prisma.actionChain.upsert({
      where: { actionKey },
      create: { actionKey, steps: JSON.stringify(steps) },
      update: {},
    });
  }
}

export async function getChainSteps(action: RouterActionKey): Promise<ChainStep[]> {
  const row = await prisma.actionChain.findUnique({ where: { actionKey: action } });
  if (!row) return CHAINS[action] ?? [];
  return parseChainSteps(row.steps);
}

export async function getAllChainSteps(): Promise<Record<string, ChainStep[]>> {
  await ensureActionChains();
  const rows = await prisma.actionChain.findMany();
  const out: Record<string, ChainStep[]> = {};
  for (const [actionKey, steps] of Object.entries(CHAINS)) out[actionKey] = steps;
  for (const r of rows) out[r.actionKey] = parseChainSteps(r.steps);
  return out;
}

// Structural rules for a stored chain (backend plan §H + chains.ts):
//  - the asyncOnly (keyless) step, when present, stays LAST — it is
//    the async last resort and can never be reordered or removed
//    through Admin;
//  - trial steps (confirmed === false) stay behind every confirmed
//    step — a claimed-only vendor can never be moved into the main
//    chain by reordering; promotion is the separate confirm action.
export function validateChainSteps(steps: ChainStep[]): string | null {
  const asyncIdx = steps.findIndex((s) => s.asyncOnly);
  if (asyncIdx !== -1 && asyncIdx !== steps.length - 1) return "The keyless session step must stay last in the chain";
  let seenTrial = false;
  for (const s of steps) {
    if (s.asyncOnly) continue;
    if (s.confirmed === false) seenTrial = true;
    else if (seenTrial) return "A trial vendor cannot sit ahead of a confirmed vendor — mark it confirmed first";
  }
  return null;
}

export async function setChainSteps(action: RouterActionKey, steps: ChainStep[]): Promise<void> {
  const err = validateChainSteps(steps);
  if (err) throw new Error(err);
  await prisma.actionChain.upsert({
    where: { actionKey: action },
    create: { actionKey: action, steps: JSON.stringify(steps) },
    update: { steps: JSON.stringify(steps) },
  });
}
