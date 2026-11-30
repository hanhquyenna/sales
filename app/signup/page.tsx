import AuthForm from "@/components/AuthForm";
import AuthLayout from "@/components/AuthLayout";
import { googleConfigured } from "@/lib/google";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>;
}) {
  const { ref } = await searchParams;
  return (
    <AuthLayout>
      <AuthForm mode="signup" googleEnabled={googleConfigured()} refCode={ref} />
    </AuthLayout>
  );
}
