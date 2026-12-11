import Link from "next/link";
import { LogoutButton } from "@/components/logout-button";
import { isAuthConfigured } from "@/lib/auth/server";
import { isDatabaseConfigured } from "@/lib/db";

export const metadata = { title: "Backoffice · Joseph Akaro", robots: { index: false } };

export default async function Denied({ searchParams }: { searchParams: Promise<{ reason?: string }> }) {
  const { reason } = await searchParams;
  const setup = reason === "setup" || !isDatabaseConfigured() || !isAuthConfigured();

  return (
    <main className="grid min-h-dvh place-items-center bg-neutral-50 p-6 text-ink">
      <div className="w-full max-w-lg rounded-3xl bg-white p-8 shadow-sm ring-1 ring-black/5">
        <p className="font-serif text-lg italic text-ink/50">Backoffice</p>
        {setup ? (
          <>
            <h1 className="mt-1 text-3xl tracking-tight">Finish the setup</h1>
            <ol className="mt-5 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-ink/70">
              <li>Run <code className="rounded bg-neutral-100 px-1">neon deploy</code> to enable Neon Auth and the image bucket (it writes the variables into <code className="rounded bg-neutral-100 px-1">.env.local</code>).</li>
              <li>Add <code className="rounded bg-neutral-100 px-1">NEON_AUTH_COOKIE_SECRET</code> (any random 32+ character string).</li>
              <li>Run <code className="rounded bg-neutral-100 px-1">npm run db:migrate -- --admin you@example.com</code> to create the tables and grant your email access.</li>
              <li>Create your account at <code className="rounded bg-neutral-100 px-1">/auth/sign-up</code> with that email.</li>
            </ol>
          </>
        ) : (
          <>
            <h1 className="mt-1 text-3xl tracking-tight">No access</h1>
            <p className="mt-3 text-sm leading-relaxed text-ink/65">
              This account isn&apos;t an admin. If this is your site, add your login email to the <code className="rounded bg-neutral-100 px-1">admins</code> table (<code className="rounded bg-neutral-100 px-1">npm run db:migrate -- --admin you@example.com</code>).
            </p>
            <div className="mt-6"><LogoutButton /></div>
          </>
        )}
        <Link href="/" className="mt-6 inline-block text-sm text-ink/60 hover:text-ink">← Back to the site</Link>
      </div>
    </main>
  );
}
