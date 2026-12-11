import { LogOut } from "lucide-react";
import { signOutAction } from "@/app/auth/actions";

export function LogoutButton() {
  return (
    <form action={signOutAction}>
      <button type="submit" className="inline-flex items-center gap-2 rounded-full border border-black/10 px-4 py-2 text-sm text-ink transition hover:bg-neutral-100">
        <LogOut className="size-4" /> Sign out
      </button>
    </form>
  );
}
