import { NextResponse } from "next/server";

// Worker authentication for the router queue API: a shared bearer token
// from the WORKER_TOKEN env var. When the platform has no token
// configured the worker endpoints REFUSE (503) — they never run open.
export function workerAuthError(req: Request): NextResponse | null {
  const token = process.env.WORKER_TOKEN;
  if (!token) {
    return NextResponse.json({ error: "worker_not_configured" }, { status: 503 });
  }
  const auth = req.headers.get("authorization") ?? "";
  if (auth !== `Bearer ${token}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  return null;
}
