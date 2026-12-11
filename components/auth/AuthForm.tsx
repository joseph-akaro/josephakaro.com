"use client";

import { startTransition, useActionState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { signInAction, signUpAction } from "@/app/auth/actions";

const input =
  "w-full rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-ink/35 focus:border-lime-500 focus:ring-4 focus:ring-lime/40";

/** Sign-in / sign-up card in the site's style, backed by Neon Auth server actions. */
export default function AuthForm({ mode, email }: { mode: "sign-in" | "sign-up"; email?: string }) {
  const signUp = mode === "sign-up";
  const [state, action, pending] = useActionState(signUp ? signUpAction : signInAction, undefined);

  // Manual submit keeps the typed email if the attempt fails (React resets forms after actions).
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => action(data));
  };

  return (
    <main className="relative isolate grid min-h-dvh place-items-center bg-white p-6 text-ink">
      <div className="glow-top pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px]" />
      <div className="w-full max-w-sm">
        <Link href="/" className="font-serif text-2xl italic">Joseph Akaro</Link>
        <div className="mt-6 rounded-3xl bg-white p-8 shadow-[0_20px_50px_-20px_rgb(0_0_0/0.25)] ring-1 ring-black/5">
          <h1 className="text-3xl tracking-tight">{signUp ? "Create account" : "Welcome back"}</h1>
          <p className="mt-1 text-sm text-ink/55">{signUp ? "Use the email your project was set up with." : "Sign in to follow your project."}</p>

          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            {state?.error && (
              <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{state.error}</p>
            )}
            {signUp && (
              <label className="block text-sm">
                Name
                <input name="name" autoComplete="name" required className={`${input} mt-1.5`} />
              </label>
            )}
            <label className="block text-sm">
              Email
              <input name="email" type="email" autoComplete="email" required defaultValue={email} className={`${input} mt-1.5`} />
            </label>
            <label className="block text-sm">
              Password
              <input name="password" type="password" autoComplete={signUp ? "new-password" : "current-password"} required minLength={signUp ? 8 : undefined} className={`${input} mt-1.5`} />
            </label>
            {signUp && (
              <label className="block text-sm">
                Confirm password
                <input name="confirm" type="password" autoComplete="new-password" required className={`${input} mt-1.5`} />
              </label>
            )}
            <button type="submit" disabled={pending} className="flex w-full items-center justify-center gap-2 rounded-full bg-ink py-2.5 text-sm font-medium text-white transition hover:bg-black disabled:opacity-60">
              {pending && <Loader2 className="size-4 animate-spin" />}
              {signUp ? "Create account" : "Sign in"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-ink/55">
            {signUp ? (
              <>Already have an account? <Link href={email ? `/auth/login?email=${encodeURIComponent(email)}` : "/auth/login"} className="text-ink underline underline-offset-4">Sign in</Link></>
            ) : (
              <>No account yet? <Link href={email ? `/auth/sign-up?email=${encodeURIComponent(email)}` : "/auth/sign-up"} className="text-ink underline underline-offset-4">Create one</Link></>
            )}
          </p>
        </div>
      </div>
    </main>
  );
}
