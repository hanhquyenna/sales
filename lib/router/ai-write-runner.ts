// AUD-271 — the internal platform runner for Write with AI jobs.
//
// ai_write jobs never wait for the external (Mac 2) worker: generation
// runs here, platform-side, because the Vertex AI leg authenticates
// as the Cloud Run runtime identity (lib/router/ai-vertex.ts). The
// runner drives the job through the same lifecycle as a worker-run
// job — queued → running → done, DbStore charges into the one credit
// ledger, LookupCache writes, per-row delivery into the table, and a
// routing-log summary — so statuses and charges are indistinguishable
// from worker-run actions. The external worker claim path never hands
// ai_write jobs out (lib/router/jobs.ts).

import { prisma } from "../prisma";
import { fetchWebsiteFactSnippet } from "../ai-write";
import { DbStore } from "./store-db";
import { completeJob, failJob, recordJobSummary } from "./jobs";
import { parseAiWritePayload, runAiWriteJob } from "./ai-write";
import { buildAiWriteAdapter } from "./ai-vertex";
import type { RoutedRow } from "./types";

export const AI_RUNNER_ID = "platform-ai";

// Fire-and-forget entry point, called right after an ai_write job is
// created. Idempotent: only a still-queued ai_write job is picked up,
// via the same conditional status flip the worker claim uses.
export async function startAiWriteJob(jobId: string): Promise<void> {
  const flipped = await prisma.routerJob.updateMany({
    where: { id: jobId, status: "queued", actionKey: "ai_write" },
    data: { status: "running", workerId: AI_RUNNER_ID, claimedAt: new Date(), heartbeatAt: new Date() },
  });
  if (flipped.count === 0) return;

  try {
    const job = await prisma.routerJob.findUnique({ where: { id: jobId } });
    if (!job) return;
    const rowRecs = await prisma.routerJobRow.findMany({ where: { jobId }, orderBy: { position: "asc" } });
    const rows: RoutedRow[] = rowRecs.map((r) => ({
      rowKey: r.rowKey,
      position: r.position,
      input: JSON.parse(r.input),
    }));
    const store = new DbStore();
    const result = await runAiWriteJob(
      {
        id: job.id,
        workspaceId: job.workspaceId,
        actionKey: "ai_write",
        isSample: job.isSample,
        isInternal: job.isInternal,
        tableId: job.tableId,
        columnId: job.columnId,
      },
      rows,
      {
        store,
        adapter: buildAiWriteAdapter(),
        payload: parseAiWritePayload(job.payload),
        // Amendment 3: website facts come from our own fetcher (the
        // Knowledge Hub's website fetcher), never from the model.
        fetchWebsiteFacts: fetchWebsiteFactSnippet,
      },
    );
    await completeJob(jobId, result);
    await store.settleJobReservations(jobId);
    await recordJobSummary(jobId, "ai_write", result.totalCostUsd);
    // Honest run-level reports for the two "cannot run" shapes: the
    // cells already carry the per-row reason; the job error is what
    // the run toast shows. Nothing was charged in either case.
    if (result.noBrief) {
      await prisma.routerJob.update({
        where: { id: jobId },
        data: { error: "This column has no brief yet — write the brief first, then run it again. Nothing was charged." },
      });
    } else if (result.unavailable) {
      await prisma.routerJob.update({
        where: { id: jobId },
        data: { error: "Write with AI is not set up on this deployment yet. Nothing was charged." },
      });
    }
  } catch (e) {
    await failJob(jobId, e instanceof Error ? e.message : "ai_write_failed").catch(() => undefined);
  }
}
