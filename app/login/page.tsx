import AuthForm from "@/components/AuthForm";
import AuthLayout from "@/components/AuthLayout";
import { googleConfigured } from "@/lib/google";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <AuthLayout>
      <AuthForm mode="login" googleEnabled={googleConfigured()} authError={error} />
    </AuthLayout>
  );
}
