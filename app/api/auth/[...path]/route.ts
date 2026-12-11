import { NextResponse } from "next/server";
import { getAuth, isAuthConfigured } from "@/lib/auth/server";

// Proxies Neon Auth (Managed Better Auth) requests from the browser.
type Handler = (req: Request, ctx: { params: Promise<{ path: string[] }> }) => Promise<Response>;

const handle = (method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH"): Handler =>
  async (req, ctx) => {
    if (!isAuthConfigured()) return NextResponse.json({ error: "Auth not configured" }, { status: 503 });
    return (getAuth().handler()[method] as Handler)(req, ctx);
  };

export const GET = handle("GET");
export const POST = handle("POST");
export const PUT = handle("PUT");
export const DELETE = handle("DELETE");
export const PATCH = handle("PATCH");
