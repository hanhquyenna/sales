import { createRequire } from "node:module";

// Clay session checker (spec §L). THE MECHANISM, stated plainly:
//
// The session this checks does NOT live in Mac 2's everyday Chrome
// profile — Chrome locks a running profile, and no headless driver
// can attach to it. Instead the worker owns a DEDICATED Playwright
// persistent profile (CLAY_PROFILE_DIR, default ~/quarry-clay-profile)
// on the worker machine. A person signs in to Clay in that profile
// once (an owner action — this code never sees or types a password);
// from then on this checker opens that profile headlessly, loads
// Clay, and classifies what it finds:
//
//   login wall reached        -> "expired"   (the session is gone)
//   signed-in app shell       -> "alive"     (+ credits when visible)
//   page/driver cannot load   -> "unreachable"
//
// If Playwright is not installed on the worker, the verdict is
// "unreachable" with that exact reason — the checker NEVER reports a
// session alive that it did not actually see.

export interface ClayPageSnapshot {
  url: string;
  title: string;
  text: string; // visible text of the loaded page (bounded)
}

export interface ClaySessionVerdict {
  state: "alive" | "expired" | "unreachable";
  detail: string;
  balanceNative: number | null; // Clay credits remaining, when read
  balanceTotalNative: number | null; // pool total ("671 / 2K"), when read
}

// Clay prints pool totals abbreviated ("2K"): parse 1,234 / 2K / 1.5M.
export function parseClayNumber(raw: string): number | null {
  const m = raw.trim().match(/^([\d,]+(?:\.\d+)?)\s*([KkMm])?$/);
  if (!m) return null;
  const base = parseFloat(m[1].replace(/,/g, ""));
  if (!Number.isFinite(base)) return null;
  const mult = m[2] ? (m[2].toLowerCase() === "k" ? 1_000 : 1_000_000) : 1;
  return Math.round(base * mult);
}

export function extractClayCredits(text: string): { remaining: number; total: number | null } | null {
  // "671 / 2K credits available" — remaining / total.
  const pair = text.match(/([\d,]+(?:\.\d+)?\s*[KkMm]?)\s*\/\s*([\d,]+(?:\.\d+)?\s*[KkMm]?)\s*credits/i);
  if (pair) {
    const remaining = parseClayNumber(pair[1]);
    if (remaining != null) return { remaining, total: parseClayNumber(pair[2]) };
  }
  // "1,234 credits available" — remaining only.
  const single = text.match(/([\d,]+(?:\.\d+)?\s*[KkMm]?)\s*credits\s+(?:available|left|remaining)/i);
  if (single) {
    const remaining = parseClayNumber(single[1]);
    if (remaining != null) return { remaining, total: null };
  }
  return null;
}

const LOGIN_URL = /\/(login|sign-in|signin)(\/|$|\?)|accounts\.clay\.com/i;
const LOGIN_TEXT = /(sign|log) in to (your account|clay)|welcome back|continue with google/i;

// Pure classification of a loaded page — the harness proves THIS
// logic against stub snapshots; the browser driver below only has to
// produce a snapshot honestly.
export function classifyClaySnapshot(snap: ClayPageSnapshot): ClaySessionVerdict {
  const credits = extractClayCredits(snap.text);
  if (LOGIN_URL.test(snap.url) || (LOGIN_TEXT.test(snap.text) && !credits)) {
    return {
      state: "expired",
      detail: "Clay presented its sign-in screen — the held session is gone; sign-in on the worker machine is required",
      balanceNative: null,
      balanceTotalNative: null,
    };
  }
  if (/app\.clay\.com/i.test(snap.url)) {
    return {
      state: "alive",
      detail: credits
        ? "Signed-in Clay shell reached; credits read from the billing menu"
        : "Signed-in Clay shell reached; credits were not visible on the page",
      balanceNative: credits?.remaining ?? null,
      balanceTotalNative: credits?.total ?? null,
    };
  }
  return {
    state: "unreachable",
    detail: `Clay loaded an unexpected page (${snap.url.slice(0, 120)}) — session state unknown`,
    balanceNative: null,
    balanceTotalNative: null,
  };
}

export interface ClayCheckOptions {
  profileDir: string;
  workspaceId?: string | null;
  timeoutMs?: number;
}

// Minimal structural types for the Playwright surface this checker
// uses — Playwright is an optional runtime dependency of the worker
// (loaded dynamically below), so its own types are not imported.
interface PwPage {
  goto: (url: string, o: Record<string, unknown>) => Promise<unknown>;
  url: () => string;
  title: () => Promise<string>;
  evaluate: (fn: string) => Promise<string>;
  getByText?: (re: RegExp) => { first: () => { click: (o: Record<string, unknown>) => Promise<void> } };
  waitForTimeout: (ms: number) => Promise<void>;
}
interface PwContext {
  pages: () => PwPage[];
  newPage: () => Promise<PwPage>;
  close: () => Promise<void>;
}
interface PwModule {
  chromium?: { launchPersistentContext: (dir: string, opts: Record<string, unknown>) => Promise<PwContext> };
}

function loadPlaywright(): PwModule | null {
  try {
    const req = createRequire(__filename);
    return req("playwright") as PwModule;
  } catch {
    return null;
  }
}

// Drive the dedicated profile. Every failure path lands on an honest
// "unreachable" verdict with the reason — never on a guessed state.
export async function checkClaySession(opts: ClayCheckOptions): Promise<ClaySessionVerdict> {
  const pw = loadPlaywright();
  if (!pw?.chromium) {
    return {
      state: "unreachable",
      detail: "Playwright is not installed on this worker, so the Clay session cannot be checked from here (see worker/README.md)",
      balanceNative: null,
      balanceTotalNative: null,
    };
  }
  const timeoutMs = opts.timeoutMs ?? 45_000;
  let context: PwContext | null = null;
  try {
    context = await pw.chromium.launchPersistentContext(opts.profileDir, {
      headless: true,
      timeout: timeoutMs,
    });
    const page = context.pages()[0] ?? (await context.newPage());
    const target = opts.workspaceId ? `https://app.clay.com/workspace/${opts.workspaceId}` : "https://app.clay.com";
    await page.goto(target, { waitUntil: "domcontentloaded", timeout: timeoutMs });
    await page.waitForTimeout(2500); // let the SPA settle
    const snapshot = async (): Promise<ClayPageSnapshot> => ({
      url: page.url(),
      title: await page.title().catch(() => ""),
      text: (await page.evaluate("document.body ? document.body.innerText : ''").catch(() => "")).slice(0, 20000),
    });
    let verdict = classifyClaySnapshot(await snapshot());
    // Alive but no credits visible: the count lives behind the
    // account/billing menu (§L) — open it if present and look again.
    if (verdict.state === "alive" && verdict.balanceNative == null && page.getByText) {
      try {
        await page.getByText(/billing|account|credits/i).first().click({ timeout: 3000 });
        await page.waitForTimeout(1200);
        const second = classifyClaySnapshot(await snapshot());
        if (second.state === "alive" && second.balanceNative != null) verdict = second;
      } catch { /* menu not found — the shell verdict stands */ }
    }
    return verdict;
  } catch (e) {
    return {
      state: "unreachable",
      detail: `Session check failed: ${String((e as Error)?.message ?? e).slice(0, 200)}`,
      balanceNative: null,
      balanceTotalNative: null,
    };
  } finally {
    await context?.close().catch(() => {});
  }
}
