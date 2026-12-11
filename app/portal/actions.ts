"use server";

import { revalidatePath } from "next/cache";
import { getAuth } from "@/lib/auth/server";
import { requireUser } from "@/lib/clients";

type Result = Promise<{ error: { message?: string } | null }>;
/** The SDK types its email-OTP methods as `unknown`; these are the Better Auth shapes it forwards. */
function emailOtp() {
  return getAuth().emailOtp as unknown as {
    sendVerificationOtp(input: { email: string; type: "email-verification" }): Result;
    verifyEmail(input: { email: string; otp: string }): Result;
  };
}

export type VerifyState = { error?: string; sent?: boolean; verified?: boolean } | undefined;

/** Emails a one-time code (sent by Neon Auth) to the signed-in user's address. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- useActionState passes the previous state
export async function sendPortalCode(_prev: VerifyState): Promise<VerifyState> {
  const { email } = await requireUser();
  const { error } = await emailOtp().sendVerificationOtp({ email, type: "email-verification" });
  if (error) return { error: error.message || "Couldn't send the code. Try again in a minute." };
  return { sent: true };
}

export async function verifyPortalCode(_prev: VerifyState, fd: FormData): Promise<VerifyState> {
  const { sql, email } = await requireUser();
  const otp = String(fd.get("otp") ?? "").replace(/\s/g, "");
  if (!/^\d{4,8}$/.test(otp)) return { sent: true, error: "Enter the code from the email." };

  const { error } = await emailOtp().verifyEmail({ email, otp });
  if (error) return { sent: true, error: "That code didn't work. Check it, or send a new one." };

  await sql`insert into verified_emails (email) values (lower(${email})) on conflict (email) do nothing`;
  revalidatePath("/portal", "layout");
  return { sent: true, verified: true };
}
