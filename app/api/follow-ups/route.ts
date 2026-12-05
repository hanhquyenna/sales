import { NextResponse } from "next/server";
import { getCurrentWorkspace } from "@/lib/auth";
import { followUpLimitError, getRules, saveRules, validateRules } from "@/lib/follow-ups";

export async function GET() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "Sign in to view follow-ups." }, { status: 401 });
  return NextResponse.json({ rules: await getRules(ctx.workspace.id) });
}

export async function PUT(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "Sign in to save follow-ups." }, { status: 401 });

  const input: unknown = await req.json().catch(() => null);
  const limitError = followUpLimitError(input);
  if (limitError) return NextResponse.json({ error: limitError }, { status: 400 });

  const result = validateRules(input);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });

  const rules = await saveRules(ctx.workspace.id, result.rules, ctx.user.name);
  return NextResponse.json({ rules });
}
