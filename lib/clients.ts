import { redirect } from "next/navigation";
import { getAuth, isAuthConfigured } from "@/lib/auth/server";
import { getSql } from "@/lib/db";

export const stages = [
  { key: "discovery", label: "Discovery", text: "Goals, scope and requirements" },
  { key: "design", label: "Design", text: "User flows, wireframes and UI" },
  { key: "development", label: "Development", text: "Building features in sprints" },
  { key: "testing", label: "Testing", text: "QA, fixes and your review" },
  { key: "launch", label: "Launch", text: "Deploying to production" },
  { key: "support", label: "Support", text: "Monitoring and improvements" },
] as const;

export type Stage = (typeof stages)[number]["key"];
export type ProjectStatus = "active" | "paused" | "completed";
export type MilestoneStatus = "upcoming" | "in_progress" | "done";

export type ClientProject = {
  id: string;
  client_name: string;
  client_email: string;
  company: string | null;
  title: string;
  summary: string;
  stage: Stage;
  status: ProjectStatus;
  start_date: string | null;
  target_date: string | null;
  live_url: string | null;
  staging_url: string | null;
  inquiry_id: string | null;
  created_at: string;
  updated_at: string;
  review_requested_at: string | null;
};

export type Milestone = {
  id: string;
  project_id: string;
  title: string;
  description: string;
  due_date: string | null;
  status: MilestoneStatus;
  sort_order: number;
  completed_at: string | null;
};

export type ProjectUpdate = { id: string; project_id: string; body: string; created_at: string };

export const stageIndex = (s: Stage) => stages.findIndex((x) => x.key === s);
export const stageLabel = (s: Stage) => stages.find((x) => x.key === s)?.label ?? s;

/** Progress from milestones when there are any (in-progress counts half), otherwise from the stage. */
export function progressOf(stage: Stage, milestones: Pick<Milestone, "status">[], status?: ProjectStatus) {
  if (status === "completed") return 100;
  if (milestones.length) {
    const score = milestones.reduce((n, m) => n + (m.status === "done" ? 1 : m.status === "in_progress" ? 0.5 : 0), 0);
    return Math.round((score / milestones.length) * 100);
  }
  return Math.round((stageIndex(stage) / (stages.length - 1)) * 100);
}

/** Dates are stored as Postgres `date`; show them without timezone drift. */
export function formatDay(value: string | null) {
  if (!value) return null;
  const d = new Date(value.length === 10 ? `${value}T12:00:00Z` : value);
  return new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(d);
}

/**
 * Signed-in user for the client portal. Admins may open any project; clients only their own,
 * and only after proving they own the email (projects are matched by email address).
 */
export async function requireUser() {
  const sql = getSql();
  if (!sql || !isAuthConfigured()) redirect("/auth/login");
  const { data: session } = await getAuth().getSession();
  const email = session?.user?.email;
  if (!email) redirect("/auth/login");
  const [flags] = await sql`
    select exists(select 1 from admins where lower(email) = lower(${email})) as admin,
           exists(select 1 from verified_emails where email = lower(${email})) as verified`;
  return {
    sql,
    email,
    name: session.user.name as string | undefined,
    isAdmin: Boolean(flags.admin),
    verified: Boolean(flags.admin || flags.verified || session.user.emailVerified),
  };
}

/** Like requireUser, but sends clients who haven't verified their email to /portal/verify first. */
export async function requireClient() {
  const user = await requireUser();
  if (!user.verified) redirect("/portal/verify");
  return user;
}

export const isUuid = (v: string) => /^[0-9a-f-]{36}$/i.test(v);
