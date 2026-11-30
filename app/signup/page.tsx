import AuthForm from "@/components/AuthForm";
import { googleConfigured } from "@/lib/google";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>;
}) {
  const { ref } = await searchParams;
  return <AuthForm mode="signup" googleEnabled={googleConfigured()} refCode={ref} />;
}
