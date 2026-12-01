import { NextResponse } from "next/server";
import { hashPassword } from "@/lib/auth";
import { consumePasswordResetToken } from "@/lib/password-reset";

// Set a new password from an emailed reset token. Consuming the token
// also signs the user out on every device (see lib/password-reset.ts).
export async function POST(req: Request) {
  const { token, password } = await req.json().catch(() => ({}));
  if (!token || !password) {
    return NextResponse.json({ error: "Token and password are required." }, { status: 400 });
  }
  if (String(password).length < 8) {
    return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
  }
  const result = await consumePasswordResetToken(String(token), await hashPassword(String(password)));
  if (!result.ok) {
    return NextResponse.json(
      {
        error:
          result.reason === "expired"
            ? "This reset link has expired. Ask for a new one."
            : "This reset link is invalid or has already been used. Ask for a new one.",
      },
      { status: 400 },
    );
  }
  return NextResponse.json({ ok: true });
}
