import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { mailConfigured } from "@/lib/email";

/* Signup onboarding persistence (AUD-126). Two calls, one per step:
   { workspaceName } renames the workspace; { answers } stores the
   segmentation answers and marks onboarding complete. The email
   verification step itself lives in the onboarding page (lib/email.ts
   sends the link via Resend); this route refuses to complete onboarding
   while the address is unverified when mail is configured, so the step
   cannot be skipped by posting here directly. */
const QUESTIONS = {
  role: ["Recruitment agency", "SaaS or B2B tech company", "Business services", "Agency or consultancy", "Something else"],
  teamSize: ["Just me", "2–10 people", "11–50 people", "51+ people"],
  firstJob: ["Find leads", "Find and verify work emails", "Enrich my lists", "Book discovery calls and meetings"],
  markets: ["United Kingdom", "United States", "UK and US", "Somewhere else"],
} as const;

type Answers = { [K in keyof typeof QUESTIONS]: string };

function validAnswers(value: unknown): value is Answers {
  if (!value || typeof value !== "object") return false;
  return (Object.keys(QUESTIONS) as (keyof typeof QUESTIONS)[]).every(
    (key) =>
      typeof (value as Record<string, unknown>)[key] === "string" &&
      (QUESTIONS[key] as readonly string[]).includes((value as Record<string, string>)[key]),
  );
}

export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const { user, workspace } = ctx;
  if (!workspace.onboardingRequired || workspace.onboardingCompletedAt) {
    return NextResponse.json({ error: "Onboarding is already complete." }, { status: 409 });
  }
  const body = await req.json().catch(() => ({}));
  // BF-04: Skip — the four questions are optional. Skipping completes
  // onboarding with the skip recorded, so the workspace is never forced
  // through segmentation to reach the app.
  if (body.skip === true) {
    await prisma.workspace.update({
      where: { id: workspace.id },
      data: { onboardingAnswers: JSON.stringify({ skipped: true }), onboardingCompletedAt: new Date() },
    });
    return NextResponse.json({ ok: true });
  }
  if (typeof body.workspaceName === "string") {
    const name = body.workspaceName.trim();
    if (!name || name.length > 80) {
      return NextResponse.json({ error: "Choose a workspace name of 1–80 characters." }, { status: 400 });
    }
    // BF-04: record the step reached, so a fresh login resumes at step 2
    // instead of restarting at step 1.
    await prisma.workspace.update({ where: { id: workspace.id }, data: { name, onboardingStep: 2 } });
    return NextResponse.json({ ok: true });
  }
  if (body.answers !== undefined) {
    if (!validAnswers(body.answers)) {
      return NextResponse.json({ error: "Answer every question to continue." }, { status: 400 });
    }
    // Verification gate (AUD-126): completing onboarding requires a
    // verified address while mail is configured. Without a key the step
    // does not exist, so dev signups are never blocked.
    if (mailConfigured() && !user.emailVerifiedAt) {
      return NextResponse.json({ error: "Verify your email first — check your inbox for the link." }, { status: 403 });
    }
    await prisma.workspace.update({
      where: { id: workspace.id },
      data: { onboardingAnswers: JSON.stringify(body.answers), onboardingCompletedAt: new Date() },
    });
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "Nothing to save." }, { status: 400 });
}
