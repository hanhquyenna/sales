import { NextResponse } from "next/server";
import { saveClayPackage } from "../../../../../../lib/router/session";
import type { ClayJobPackage } from "../../../../../../lib/router/clay-package";
import { workerAuthError } from "../../../../../../lib/router/worker-auth";

// POST /api/worker/jobs/[id]/clay-package { workerId, package } — the
// worker posts the Clay guided-run package it assembled for a job
// that ended waiting_external (AUD-253 seam). The package marks the
// job ready for a guided GUI run in Clay on Mac 2; posting it never
// runs anything anywhere.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const authError = workerAuthError(req);
  if (authError) return authError;
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const pkg = (body as { package?: ClayJobPackage } | null)?.package;
  if (
    !pkg || typeof pkg !== "object" || pkg.kind !== "clay-guided-run" || pkg.jobId !== id ||
    !Array.isArray(pkg.rows) || !Array.isArray(pkg.steps)
  ) {
    return NextResponse.json({ error: "invalid_package" }, { status: 400 });
  }
  const result = await saveClayPackage(id, pkg);
  if (result === "job_not_found") return NextResponse.json({ error: "job_not_found" }, { status: 404 });
  if (result === "job_not_waiting_external") return NextResponse.json({ error: "job_not_waiting_external" }, { status: 409 });
  return NextResponse.json({ ok: true });
}
