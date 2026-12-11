import { redirect } from "next/navigation";
import { requireUser } from "@/lib/clients";
import VerifyEmail from "@/components/portal/VerifyEmail";

export default async function VerifyPage() {
  const { email, verified } = await requireUser();
  if (verified) redirect("/portal");
  return <VerifyEmail email={email} />;
}
