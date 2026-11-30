import AuthForm from "@/components/AuthForm";
import { googleConfigured } from "@/lib/google";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return <AuthForm mode="login" googleEnabled={googleConfigured()} authError={error} />;
}
