"use client";

import { startTransition, useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MailCheck } from "lucide-react";
import { sendPortalCode, verifyPortalCode, type VerifyState } from "@/app/portal/actions";

export default function VerifyEmail({ email }: { email: string }) {
  const router = useRouter();
  const [sendState, send, sending] = useActionState(sendPortalCode, undefined as VerifyState);
  const [verifyState, verify, verifying] = useActionState(verifyPortalCode, undefined as VerifyState);
  const sent = sendState?.sent || verifyState?.sent;
  const verified = Boolean(verifyState?.verified);

  useEffect(() => {
    if (verified) router.replace("/portal");
  }, [verified, router]);

  return (
    <div className="mx-auto mt-10 max-w-md rounded-3xl bg-white p-8 text-center shadow-sm ring-1 ring-black/5">
      <span className="mx-auto grid size-14 place-items-center rounded-full bg-lime text-ink"><MailCheck className="size-6" /></span>
      <h1 className="mt-5 text-3xl tracking-tight">Confirm your email</h1>
      <p className="mt-2 text-sm leading-relaxed text-ink/60">
        Your project is private. To make sure it&apos;s really you, I&apos;ll send a one-time code to <b className="text-ink">{email}</b>.
      </p>

      {(sendState?.error || verifyState?.error) && (
        <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{verifyState?.error || sendState?.error}</p>
      )}

      {!sent ? (
        <button
          type="button"
          onClick={() => startTransition(() => send())}
          disabled={sending}
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-ink px-6 py-2.5 text-sm font-medium text-white transition hover:bg-black disabled:opacity-60"
        >
          {sending && <Loader2 className="size-4 animate-spin" />} Email me a code
        </button>
      ) : (
        <form
          className="mt-6 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            startTransition(() => verify(data));
          }}
        >
          <input
            name="otp"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            maxLength={8}
            placeholder="Code from the email"
            className="w-full rounded-2xl border border-black/10 px-4 py-3 text-center font-mono text-xl tracking-[0.4em] outline-none transition placeholder:font-sans placeholder:text-sm placeholder:tracking-normal placeholder:text-ink/35 focus:border-lime-500 focus:ring-4 focus:ring-lime/40"
          />
          <button type="submit" disabled={verifying} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink py-2.5 text-sm font-medium text-white transition hover:bg-black disabled:opacity-60">
            {verifying && <Loader2 className="size-4 animate-spin" />} Verify
          </button>
          <button type="button" onClick={() => startTransition(() => send())} disabled={sending} className="text-xs text-ink/50 underline underline-offset-4 hover:text-ink">
            {sending ? "Sending…" : "Send a new code"}
          </button>
          <p className="text-xs text-ink/40">Check spam if it hasn&apos;t arrived within a minute.</p>
        </form>
      )}
    </div>
  );
}
