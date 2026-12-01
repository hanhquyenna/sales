import { redirect } from "next/navigation";
import AuthLayout from "@/components/AuthLayout";
import OnboardingFlow from "@/components/OnboardingFlow";
import { getCurrentWorkspace } from "@/lib/auth";
import { mailConfigured } from "@/lib/email";

export const dynamic = "force-dynamic";

/* Signup onboarding (AUD-126): Clay names the workspace ("Let's Build!
   Choose a name for your workspace") and asks segmentation questions
   before the app opens. Accounts created before this shipped have
   onboardingRequired=false and never see this page. Email verification is
   the step before those two — but only while mail is configured
   (RESEND_API_KEY set); without a key the step is skipped, never
   blocking signups in dev. */
export default async function Page() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) redirect("/login");
  const { user, workspace } = ctx;
  if (!workspace.onboardingRequired || workspace.onboardingCompletedAt) {
    redirect("/app");
  }
  return (
    <AuthLayout>
      <OnboardingFlow
        initialName={workspace.name}
        initialStep={workspace.onboardingStep === 2 ? 2 : 1}
        email={user.email}
        requireVerification={mailConfigured() && !user.emailVerifiedAt}
      />
    </AuthLayout>
  );
}
