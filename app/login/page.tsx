import AuthForm from "@/components/AuthForm";
import AuthLayout from "@/components/AuthLayout";
import { googleConfigured } from "@/lib/google";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; reset?: string }>;
}) {
  const { error, reset } = await searchParams;
  return (
    <AuthLayout>
      <AuthForm
        mode="login"
        googleEnabled={googleConfigured()}
        authError={error}
        notice={reset ? "Your password has been reset. Log in with your new password." : undefined}
      />
    </AuthLayout>
  );
}
