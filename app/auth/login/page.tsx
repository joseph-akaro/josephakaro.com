import AuthForm from "@/components/auth/AuthForm";

export const metadata = { title: "Sign in · Joseph Akaro", robots: { index: false } };

export default function LoginPage() {
  return <AuthForm mode="sign-in" />;
}
