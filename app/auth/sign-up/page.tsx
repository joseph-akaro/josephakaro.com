import AuthForm from "@/components/auth/AuthForm";

export const metadata = { title: "Create account · Joseph Akaro", robots: { index: false } };

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const { email } = await searchParams;
  return <AuthForm mode="sign-up" email={typeof email === "string" ? email.slice(0, 200) : undefined} />;
}
