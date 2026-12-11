import AuthForm from "@/components/auth/AuthForm";

export const metadata = { title: "Create account · Joseph Akaro", robots: { index: false } };

export default function SignUpPage() {
  return <AuthForm mode="sign-up" />;
}
