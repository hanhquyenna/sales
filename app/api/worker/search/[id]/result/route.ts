import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { workerAuthError } from "@/lib/router/worker-auth";
import type { SearchResult, SearchStep, StdRecord } from "@/lib/search/types";

function validCost(cost: unknown): cost is number {
  return typeof cost === "number" && Number.isFinite(cost) && cost >= 0;
}

function validRecord(record: StdRecord | null): boolean {
  return !!record && (record.kind === "person" || record.kind === "company")
    && typeof record.identity === "string" && !!record.data && typeof record.data === "object"
    && !Array.isArray(record.data) && Object.values(record.data).every((value) => typeof value === "string");
}

function validResult(result: SearchResult | undefined): result is SearchResult {
  return !!result && typeof result.sample === "boolean"
    && (result.total === null || (Number.isSafeInteger(result.total) && result.total >= 0))
    && Array.isArray(result.records) && result.records.every(validRecord);
}

function validStep(step: SearchStep | null): boolean {
  return !!step && typeof step.vendor === "string"
    && (step.accountKey === null || typeof step.accountKey === "string")
    && ["hit", "miss", "error", "skipped"].includes(step.outcome)
    && typeof step.reason === "string" && Number.isSafeInteger(step.records) && step.records >= 0
    && validCost(step.costUsd) && validCost(step.ms);
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const authError = workerAuthError(req);
  if (authError) return authError;
  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body || typeof body.workerId !== "string" || !body.workerId.trim() || typeof body.ok !== "boolean"
    || typeof body.vendor !== "string" || !Array.isArray(body.steps) || !body.steps.every(validStep)
    || !validCost(body.costUsd) || ((body.ok || body.result !== undefined) && !validResult(body.result))
    || (body.error !== undefined && typeof body.error !== "string")) {
    return NextResponse.json({ error: "invalid_result" }, { status: 400 });
  }

  const request = await prisma.searchRequest.findUnique({
    where: { id },
    select: { status: true, workerId: true, limit: true, phase: true },
  });
  if (!request) return NextResponse.json({ error: "search_not_found" }, { status: 404 });
  if (request.workerId !== body.workerId || request.status === "queued") {
    return NextResponse.json({ error: "search_not_claimed_by_worker" }, { status: 409 });
  }
  if (request.status !== "claimed") return NextResponse.json({ ok: true });

  const submitted: SearchResult | undefined = body.result;
  const ok = body.ok && !submitted?.sample;
  const result = ok && submitted ? {
    total: submitted.total,
    records: request.phase === "count" ? [] : submitted.records.slice(0, request.limit),
    sample: false,
  } : undefined;
  await prisma.searchRequest.updateMany({
    where: { id, workerId: body.workerId, status: "claimed" },
    data: {
      status: ok ? "done" : "failed",
      result: result ? JSON.stringify(result) : "",
      vendor: body.vendor,
      steps: JSON.stringify(body.steps),
      records: result?.records.length ?? 0,
      costUsd: body.costUsd,
      sample: result?.sample ?? false,
      error: ok ? "" : body.error ?? "search_failed",
      finishedAt: new Date(),
    },
  });
  return NextResponse.json({ ok: true });
}
