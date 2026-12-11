"use server";

import { redirect } from "next/navigation";
import { getAuth, isAuthConfigured } from "@/lib/auth/server";
import { getSql } from "@/lib/db";

export type AuthState = { error?: string } | undefined;

const field = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

/** Admins land in the backoffice; everyone else (clients) in their portal. */
async function homeFor(email: string) {
  const sql = getSql();
  if (!sql) return "/portal";
  const rows = await sql`select 1 from admins where lower(email) = lower(${email}) limit 1`;
  return rows.length ? "/dashboard" : "/portal";
}

export async function signInAction(_prev: AuthState, fd: FormData): Promise<AuthState> {
  if (!isAuthConfigured()) return { error: "Login isn't set up yet — Neon Auth environment variables are missing." };
  const email = field(fd, "email");
  const password = String(fd.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password." };

  const { error } = await getAuth().signIn.email({ email, password });
  if (error) return { error: "Incorrect email or password." };
  redirect(await homeFor(email));
}

export async function signUpAction(_prev: AuthState, fd: FormData): Promise<AuthState> {
  if (!isAuthConfigured()) return { error: "Sign-up isn't set up yet — Neon Auth environment variables are missing." };
  const name = field(fd, "name");
  const email = field(fd, "email");
  const password = String(fd.get("password") ?? "");
  if (!name || !email) return { error: "Enter your name and email." };
  if (password.length < 8) return { error: "Use a password of at least 8 characters." };
  if (password !== String(fd.get("confirm") ?? "")) return { error: "Passwords don't match." };

  const { error } = await getAuth().signUp.email({ name, email, password });
  if (error) return { error: error.message || "Couldn't create the account." };
  redirect(await homeFor(email));
}

export async function signOutAction() {
  if (isAuthConfigured()) await getAuth().signOut();
  redirect("/auth/login");
}
