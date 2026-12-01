// AUD-271 — the Write with AI job runner core.
//
// Runs one ai_write RouterJob against any RouterStore (DbStore on the
// platform, so cache and row delivery are indistinguishable from
// worker-run actions). Mirrors the engine's bookkeeping pattern:
// a mutation lock serialises saves, while generations run
// concurrently across rows. The action is free, so no charge path
// exists here at all — every row records customerCharge 0.
//
// Per row, in order:
//   1. Required fields — a row missing one is never generated for:
//      it is SKIPPED at 0 charge with the plain reason in the cell,
//      or filled with the column's fallback text, marked as fallback.
//   2. Cache — the same brief + Knowledge Hub context + row data
//      serves the saved text. Write with AI is FREE (owner decision,
//      1 Dec 2026): a cache hit costs exactly what a fresh write
//      costs — nothing. There is no cached price tier.
//   3. Generation — also free. A run whose brief is empty, or whose
//      AI leg is not configured, writes the honest reason into every
//      cell — output is never faked.

import { createHash } from "node:crypto";
import {
  aiWriteFieldLabel,
  checkFabrication,
  leadFromInput,
  missingRequiredFields,
  parseAiWriteConfig,
  type AiWriteConfig,
} from "../ai-write";
import type { JobRunResult } from "./engine";
import type { RoutedJobInfo, RoutedRow, RouterStore } from "./types";
import { AI_WRITE_VENDOR, type AiWriteAdapter, type AiWriteOutcome, type AiWriteRequest } from "./ai-vertex";

export interface AiWriteJobPayload {
  config: AiWriteConfig;
  contextText: string;
  contextHash?: string;
  usedParts?: string[];
}

export function parseAiWritePayload(raw: string | null | undefined): AiWriteJobPayload | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as { config?: unknown; contextText?: unknown; contextHash?: unknown; usedParts?: unknown };
    return {
      config: parseAiWriteConfig(JSON.stringify(v.config ?? {})),
      contextText: typeof v.contextText === "string" ? v.contextText : "",
      contextHash: typeof v.contextHash === "string" ? v.contextHash : undefined,
      usedParts: Array.isArray(v.usedParts) ? v.usedParts.filter((p): p is string => typeof p === "string") : undefined,
    };
  } catch {
    return null;
  }
}

export interface AiWriteRunResult extends JobRunResult {
  unavailable: boolean; // the AI leg is not configured on this deployment
  noBrief: boolean; // the column has no brief yet
}

class Mutex {
  private tail: Promise<void> = Promise.resolve();
  async run<T>(fn: () => Promise<T>): Promise<T> {
    let release!: () => void;
    const next = new Promise<void>((r) => (release = r));
    const prev = this.tail;
    this.tail = next;
    await prev;
    try {
      return await fn();
    } finally {
      release();
    }
  }
}

export async function runAiWriteJob(
  job: RoutedJobInfo,
  rows: RoutedRow[],
  opts: {
    store: RouterStore;
    adapter: AiWriteAdapter;
    payload: AiWriteJobPayload | null;
    concurrency?: number;
    // Amendment 3: our own website fetcher (the platform runner
    // passes lib/ai-write's fetchWebsiteFactSnippet). Results are
    // cached per company domain for the length of the job, so a
    // 50-row table across 10 companies fetches 10 pages.
    fetchWebsiteFacts?: (domain: string) => Promise<string | null>;
  },
): Promise<AiWriteRunResult> {
  const startedAt = Date.now();
  const { store, adapter } = opts;
  const config = opts.payload?.config ?? parseAiWriteConfig(null);
  const contextText = opts.payload?.contextText ?? "";
  const noBrief = !config.brief.trim();
  const unavailable = !noBrief && !adapter.available();

  const lock = new Mutex();
  const write = <T,>(fn: () => Promise<T>): Promise<T> => lock.run(fn);
  let found = 0;

  // Per-domain website-facts cache for this job (amendment 3).
  const websiteCache = new Map<string, Promise<string | null>>();
  const domainFacts = (domain: string): Promise<string | null> => {
    const key = domain.trim().toLowerCase().replace(/^www\./, "");
    let p = websiteCache.get(key);
    if (!p) {
      p = (opts.fetchWebsiteFacts?.(key) ?? Promise.resolve(null)).catch(() => null);
      websiteCache.set(key, p);
    }
    return p;
  };

  const log = (row: RoutedRow, step: number, vendor: string, outcome: "hit" | "error" | "skipped", fallbackReason: string) =>
    write(() => store.logStep(job.id, "ai_write", {
      rowKey: row.rowKey, step, vendor, accountId: null, accountKey: null,
      tier: 0, outcome, fallbackReason, costNative: 0,
    }));

  const save = (row: RoutedRow, r: { status: "found" | "not_found" | "cached"; result: Record<string, unknown>; customerCharge: number }) =>
    write(() => store.saveRowResult(job.id, row, { ...r, vendorUsed: null }));

  async function failRow(row: RoutedRow, error: string, reason: string): Promise<void> {
    await log(row, 1, AI_WRITE_VENDOR, "skipped", reason);
    await save(row, {
      status: "not_found",
      result: { status: "failed", value: "", payload: { error }, supplier: AI_WRITE_VENDOR, demo: false, costUsd: 0 },
      customerCharge: 0,
    });
  }

  async function processRow(row: RoutedRow): Promise<void> {
    if (noBrief) {
      await failRow(row, "no_brief", "no_brief");
      return;
    }
    if (unavailable) {
      await failRow(row, "ai_not_configured", "ai_not_configured");
      return;
    }

    const lead = leadFromInput(row.input);

    // 1) Required fields — skip or fallback, never generate, never charge.
    const missing = missingRequiredFields(lead, config);
    if (missing.length > 0) {
      const missingLabels = missing.map(aiWriteFieldLabel).join(", ");
      await log(row, 1, AI_WRITE_VENDOR, "skipped", `missing_field:${missing[0]}`);
      if (config.fallbackText.trim()) {
        await save(row, {
          status: "not_found",
          result: {
            status: "fallback",
            value: config.fallbackText,
            payload: { fallback: true, missing, text: config.fallbackText },
            supplier: AI_WRITE_VENDOR, demo: false, costUsd: 0,
          },
          customerCharge: 0,
        });
      } else {
        await save(row, {
          status: "not_found",
          result: {
            status: "skipped",
            value: `Skipped — missing ${missingLabels}`,
            payload: { missing, reason: `Skipped — missing ${missingLabels}` },
            supplier: AI_WRITE_VENDOR, demo: false, costUsd: 0,
          },
          customerCharge: 0,
        });
      }
      return;
    }

    // 2) Website facts (amendment 3) — our fetcher, the row's company
    // homepage, cached per domain across the job. Failures degrade to
    // no website facts; they never block the row and never cost extra.
    // The snippet joins the cache digest: if the site's words change,
    // the saved text no longer matches and the row writes fresh.
    let websiteFacts: string | undefined;
    let effectiveInput = row.input;
    if (config.useWebsiteFacts && opts.fetchWebsiteFacts && lead.domain) {
      websiteFacts = (await domainFacts(lead.domain)) ?? undefined;
      if (websiteFacts) {
        effectiveInput = {
          ...row.input,
          aiCacheKey: createHash("sha256").update(`${row.input.aiCacheKey ?? ""}|${websiteFacts}`).digest("hex"),
        };
      }
    }

    // 3) Cache — same brief + context + row data (+ website facts).
    // A hit serves the saved text at no charge: Write with AI is
    // free, so a cached row costs the same as a fresh one (nothing).
    if (!job.isSample) {
      const cached = await store.getCache(job.workspaceId, "ai_write", effectiveInput);
      if (cached && typeof cached.value === "string" && cached.value) {
        await log(row, 0, "Cache", "hit", "");
        await save(row, {
          status: "cached",
          result: {
            status: "written", value: cached.value, payload: cached.payload,
            supplier: cached.supplier, demo: !!(cached.payload as { demo?: unknown })?.demo,
            costUsd: 0, cached: true,
          },
          customerCharge: 0,
        });
        found++;
        return;
      }
    }

    // 4) Generation — delivered when text comes back COMPLETE and
    // passes the mechanical anti-fabrication check (amendment 3).
    //
    // Completeness gate (live defect, rev 00017): a hit whose finish
    // reason is not STOP is a cut-off fragment ("Hi George, I'm
    // reaching"), never a result. It is regenerated ONCE with a
    // boosted output budget; if it still comes back cut off, the row
    // takes the honest fallback path (brief-only generic, marked) or
    // fails plainly. Fragments are never saved, never cached, never
    // charged. Fabrication failures follow the same shape: strict
    // regen once, then the marked generic fallback. The sign-off
    // gate (rev 00021) extends "complete": a full email that stops
    // after the body with no sign-off line takes the same path.
    const baseReq = {
      brief: config.brief, mode: config.mode, contextText, lead,
      websiteFacts, exampleEmail: config.exampleEmail || undefined,
    };
    const factSources = { lead, contextText, brief: config.brief, websiteFacts };
    const isTruncated = (o: AiWriteOutcome): boolean =>
      o.kind === "hit" && typeof o.finishReason === "string" && o.finishReason !== "STOP";
    // Sign-off gate (live defect, rev 00021): in full-email mode a
    // hit that ends after the body with no sign-off line is not a
    // finished email — the live model returned subject + greeting +
    // one body sentence and stopped, and the runner stored it as a
    // completed write. The detection mirrors the acceptance gate's
    // own completeness check (gate/run-gate.mjs, assessWritten): the
    // same sign-off pattern, tested on the body after the Subject
    // line is stripped. Treated exactly like a truncation: one
    // regen, then the honest fallback path. Snippet mode is exempt —
    // a snippet is not a full email and carries no sign-off.
    const SIGNOFF_RE = /(best( regards)?|regards|thanks|thank you|cheers|talk soon|kind regards)/i;
    const lacksSignoff = (o: AiWriteOutcome): boolean => {
      if (config.mode !== "email" || o.kind !== "hit") return false;
      const body = o.text.replace(/^subject:[^\n]*(\n+|$)/i, "").trim();
      return !SIGNOFF_RE.test(body);
    };
    const isIncomplete = (o: AiWriteOutcome): boolean => isTruncated(o) || lacksSignoff(o);

    async function generateComplete(req: AiWriteRequest): Promise<AiWriteOutcome> {
      const first = await adapter.generate(req);
      if (first.kind !== "hit" || !isIncomplete(first)) return first;
      await log(row, 2, AI_WRITE_VENDOR, "error", isTruncated(first) ? "truncated_response" : "missing_signoff");
      return adapter.generate({ ...req, boostBudget: true, ...(lacksSignoff(first) ? { signoffReminder: true } : {}) });
    }

    // The brief-only generic version, marked as fallback, charged 0,
    // never cached. Returns "saved" when it landed; otherwise the
    // outcome that prevented it (an error, or a still-incomplete hit).
    async function saveGenericFallback(reason: "fabrication" | "truncated" | "signoff"): Promise<"saved" | AiWriteOutcome> {
      const generic = await generateComplete({ brief: config.brief, mode: config.mode, contextText: "", lead: {}, genericOnly: true });
      if (generic.kind !== "hit" || isIncomplete(generic)) return generic;
      await log(row, 3, AI_WRITE_VENDOR, "skipped", reason === "fabrication" ? "fabrication_fallback" : reason === "truncated" ? "truncated_fallback" : "signoff_fallback");
      await save(row, {
        status: "not_found",
        result: {
          status: "fallback",
          value: generic.text,
          payload: { fallback: true, ...(reason === "fabrication" ? { fabrication: true } : reason === "truncated" ? { truncated: true } : { missingSignoff: true }), text: generic.text },
          supplier: AI_WRITE_VENDOR, demo: !!generic.demo, costUsd: 0,
        },
        customerCharge: 0,
      });
      return "saved";
    }

    let outcome = await generateComplete(baseReq);
    if (outcome.kind === "hit" && isIncomplete(outcome)) {
      const reason = isTruncated(outcome) ? "truncated" : "signoff";
      const fb = await saveGenericFallback(reason);
      if (fb === "saved") return;
      if (fb.kind === "error") {
        outcome = fb;
      } else {
        await failRow(row, reason === "truncated" ? "ai_truncated" : "ai_missing_signoff", reason === "truncated" ? "truncated_response" : "missing_signoff");
        return;
      }
    }
    if (outcome.kind === "hit" && !checkFabrication(outcome.text, factSources).ok) {
      await log(row, 2, AI_WRITE_VENDOR, "error", "fabrication_check");
      const retry = await generateComplete({ ...baseReq, strictMode: true });
      if (retry.kind === "hit" && !isIncomplete(retry) && checkFabrication(retry.text, factSources).ok) {
        outcome = retry;
      } else if (retry.kind === "error") {
        outcome = retry;
      } else {
        const fb = await saveGenericFallback("fabrication");
        if (fb === "saved") return;
        if (fb.kind === "error") {
          outcome = fb;
        } else {
          await failRow(row, isTruncated(fb) ? "ai_truncated" : "ai_missing_signoff", isTruncated(fb) ? "truncated_response" : "missing_signoff");
          return;
        }
      }
    }
    if (outcome.kind === "error") {
      await log(row, 1, AI_WRITE_VENDOR, "error", outcome.errorKind);
      await save(row, {
        status: "not_found",
        result: { status: "failed", value: "", payload: { error: outcome.message }, supplier: AI_WRITE_VENDOR, demo: false, costUsd: 0 },
        customerCharge: 0,
      });
      return;
    }
    await log(row, 1, AI_WRITE_VENDOR, "hit", "");
    if (!job.isSample) {
      await write(() => store.putCache(job.workspaceId, "ai_write", effectiveInput, {
        status: "written", value: outcome.text,
        payload: { text: outcome.text, mode: config.mode, demo: !!outcome.demo },
        supplier: AI_WRITE_VENDOR, demo: !!outcome.demo, costUsd: 0,
      }, AI_WRITE_VENDOR, 0));
    }
    await save(row, {
      status: "found",
      result: {
        status: "written", value: outcome.text,
        payload: { text: outcome.text, mode: config.mode, demo: !!outcome.demo },
        supplier: AI_WRITE_VENDOR, demo: !!outcome.demo, costUsd: 0,
      },
      customerCharge: 0,
    });
    found++;
  }

  const concurrency = Math.max(1, opts.concurrency ?? 4);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(concurrency, rows.length) }, async () => {
      while (next < rows.length) {
        const row = rows[next++];
        await processRow(row);
      }
    }),
  );

  const durationMs = Date.now() - startedAt;
  return {
    found,
    total: rows.length,
    waitingExternal: false,
    durationMs,
    rowsPerSec: durationMs > 0 ? Math.round((rows.length / (durationMs / 1000)) * 100) / 100 : rows.length,
    totalCostUsd: 0,
    unavailable,
    noBrief,
  };
}
