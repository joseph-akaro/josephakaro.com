import { NextResponse, type NextRequest } from "next/server";
import { getAuth, isAuthConfigured } from "@/lib/auth/server";

/** Backoffice and client portal routes: send signed-out visitors to the login page and keep the session fresh. */
export default async function proxy(request: NextRequest) {
  // Before Neon Auth is set up, let /dashboard explain the setup steps.
  if (!isAuthConfigured()) return NextResponse.next();
  return getAuth().middleware({ loginUrl: "/auth/login" })(request);
}

export const config = {
  matcher: ["/dashboard/:path*", "/portal/:path*"],
};
