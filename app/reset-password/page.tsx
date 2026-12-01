import AuthLayout from "@/components/AuthLayout";
import ResetPasswordForm from "@/components/ResetPasswordForm";
import { peekPasswordResetToken } from "@/lib/password-reset";
import Link from "next/link";

// The emailed reset link lands here. The token is only PEEKED on this
// GET (never consumed — a mail scanner following the link must not burn
// it); the form's POST is what consumes it. An invalid or expired link
// gets a plain explanation and the way back, not a dead form.
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const peek = token ? await peekPasswordResetToken(token) : { ok: false, reason: "invalid" };
  return (
    <AuthLayout>
      {peek.ok && token ? (
        <ResetPasswordForm token={token} />
      ) : (
        <div>
          <h1 className="text-2xl font-bold">
            {peek.reason === "expired" ? "This reset link has expired" : "This reset link doesn't work"}
          </h1>
          <p className="mt-1.5 text-sm text-ink-soft">
            {peek.reason === "expired"
              ? "Reset links last 1 hour. Ask for a new one and use it straight away."
              : "The link is invalid or has already been used. Ask for a new reset link."}
          </p>
          <Link href="/forgot-password" className="btn-site btn-site-primary mt-6 w-full">
            Ask for a new reset link
          </Link>
          <p className="mt-5 text-sm text-ink-soft">
            Remembered it?{" "}
            <Link href="/login" className="font-semibold text-accent">
              Log in
            </Link>
          </p>
        </div>
      )}
    </AuthLayout>
  );
}
