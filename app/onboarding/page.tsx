import { redirect } from "next/navigation";
import AuthLayout from "@/components/AuthLayout";
import OnboardingFlow from "@/components/OnboardingFlow";
import { getCurrentWorkspace } from "@/lib/auth";

export const dynamic = "force-dynamic";

/* Signup onboarding (AUD-126): Clay names the workspace ("Let's Build!
   Choose a name for your workspace") and asks segmentation questions
   before the app opens. Accounts created before this shipped have
   onboardingRequired=false and never see this page. */
export default async function Page() {
  const ctx = await getCurrentWorkspace();
  if (!ctx) redirect("/login");
  const { workspace } = ctx;
  if (!workspace.onboardingRequired || workspace.onboardingCompletedAt) {
    redirect("/app");
  }
  return (
    <AuthLayout>
      <OnboardingFlow initialName={workspace.name} />
    </AuthLayout>
  );
}
