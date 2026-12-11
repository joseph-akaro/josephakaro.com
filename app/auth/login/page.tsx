import AuthForm from "@/components/auth/AuthForm";

export const metadata = { title: "Sign in · Joseph Akaro", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const { email } = await searchParams;
  return <AuthForm mode="sign-in" email={typeof email === "string" ? email.slice(0, 200) : undefined} />;
}
