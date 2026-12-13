"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { isUuid, progressOf, stageLabel, stages, type Milestone, type Stage } from "@/lib/clients";
import { clientInviteEmail, clientUpdateEmail, reviewRequestEmail, sendEmail } from "@/lib/notify";
import { getProfile } from "@/lib/profile";

export type ClientFormState = { error?: string; notice?: string } | undefined;

const text = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();
const optional = (fd: FormData, key: string) => text(fd, key) || null;
const day = (fd: FormData, key: string) => (/^\d{4}-\d{2}-\d{2}$/.test(text(fd, key)) ? text(fd, key) : null);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STAGES = stages.map((s) => s.key) as string[];

function refresh(id?: string) {
  revalidatePath("/dashboard/clients", "layout");
  revalidatePath("/portal", "layout");
  if (id) revalidatePath(`/dashboard/clients/${id}`);
}

// ---------------------------------------------------------------------------
// Client projects
// ---------------------------------------------------------------------------

export async function saveClientProject(_prev: ClientFormState, fd: FormData): Promise<ClientFormState> {
  const { sql } = await requireAdmin();

  const id = optional(fd, "id");
  if (id && !isUuid(id)) return { error: "Invalid project id." };

  const p = {
    client_name: text(fd, "client_name"),
    client_email: text(fd, "client_email").toLowerCase(),
    company: optional(fd, "company"),
    title: text(fd, "title"),
    summary: text(fd, "summary"),
    stage: text(fd, "stage") || "discovery",
    status: text(fd, "status") || "active",
    start_date: day(fd, "start_date"),
    target_date: day(fd, "target_date"),
    live_url: optional(fd, "live_url"),
    staging_url: optional(fd, "staging_url"),
    inquiry_id: optional(fd, "inquiry_id"),
  };

  if (!p.client_name) return { error: "Client name is required." };
  if (!EMAIL.test(p.client_email)) return { error: "Enter the client's email — they'll sign in with it." };
  if (!p.title) return { error: "Project title is required." };
  if (!STAGES.includes(p.stage)) return { error: "Pick a stage." };
  if (!["active", "paused", "completed"].includes(p.status)) return { error: "Pick a status." };
  for (const [label, url] of [["Live URL", p.live_url], ["Staging URL", p.staging_url]] as const) {
    if (url && !/^https?:\/\//i.test(url)) return { error: `${label} must start with https://` };
  }
  if (p.inquiry_id && !isUuid(p.inquiry_id)) p.inquiry_id = null;

  let projectId = id;
  try {
    if (id) {
      await sql`
        update client_projects set
          client_name = ${p.client_name}, client_email = ${p.client_email}, company = ${p.company},
          title = ${p.title}, summary = ${p.summary}, stage = ${p.stage}, status = ${p.status},
          start_date = ${p.start_date}, target_date = ${p.target_date},
          live_url = ${p.live_url}, staging_url = ${p.staging_url}
        where id = ${id}`;
    } else {
      const [row] = await sql`
        insert into client_projects (client_name, client_email, company, title, summary, stage, status,
                                     start_date, target_date, live_url, staging_url, inquiry_id)
        values (${p.client_name}, ${p.client_email}, ${p.company}, ${p.title}, ${p.summary}, ${p.stage}, ${p.status},
                ${p.start_date}, ${p.target_date}, ${p.live_url}, ${p.staging_url}, ${p.inquiry_id})
        returning id`;
      projectId = row.id as string;
      // Onboarding from an inquiry closes it in the inbox.
      if (p.inquiry_id) await sql`update inquiries set status = 'replied' where id = ${p.inquiry_id} and status = 'new'`;
      // Start with a sensible plan the admin can edit.
      if (fd.get("starter_milestones") === "on") {
        const plan = ["Kickoff & requirements", "Designs approved", "Core features built", "Testing & your review", "Launch"];
        for (const [i, title] of plan.entries()) {
          await sql`insert into milestones (project_id, title, sort_order, status)
                    values (${projectId}, ${title}, ${i}, ${i === 0 ? "in_progress" : "upcoming"})`;
        }
      }
    }
  } catch (e) {
    return { error: (e as Error).message || "Couldn't save the project." };
  }

  let notice = "";
  if (fd.get("send_invite") === "on") {
    const err = await sendEmail(clientInviteEmail({ clientName: p.client_name, clientEmail: p.client_email, title: p.title }));
    notice = err ? `&invite=failed&reason=${encodeURIComponent(err.slice(0, 300))}` : `&invite=sent`;
  }

  refresh(projectId ?? undefined);
  redirect(`/dashboard/clients/${projectId}?saved=1${notice}`);
}

export async function deleteClientProject(fd: FormData) {
  const { sql } = await requireAdmin();
  const id = text(fd, "id");
  if (isUuid(id)) await sql`delete from client_projects where id = ${id}`;
  refresh();
  redirect("/dashboard/clients?deleted=1");
}

export async function sendInvite(fd: FormData) {
  const { sql } = await requireAdmin();
  const id = text(fd, "id");
  if (!isUuid(id)) return;
  const [p] = await sql`select client_name, client_email, title from client_projects where id = ${id}`;
  if (!p) return;
  const err = await sendEmail(clientInviteEmail({ clientName: p.client_name, clientEmail: p.client_email, title: p.title }));
  redirect(`/dashboard/clients/${id}?invite=${err ? `failed&reason=${encodeURIComponent(err.slice(0, 300))}` : "sent"}`);
}

/** Emails the client links to review you on Google and/or Trustpilot (whichever are set in Profile → Review links). */
export async function requestReview(fd: FormData) {
  const { sql } = await requireAdmin();
  const id = text(fd, "id");
  if (!isUuid(id)) return;
  const [[p], profile] = await Promise.all([sql`select client_name, client_email, title from client_projects where id = ${id}`, getProfile()]);
  if (!p) return;

  const links = [
    { label: "Google", href: profile.googleReviewUrl },
    { label: "Trustpilot", href: profile.trustpilotUrl },
  ].filter((l) => l.href);
  let err: string | null = links.length ? null : "Add your Google or Trustpilot review link in Profile → Review links first.";
  if (!err) err = await sendEmail(reviewRequestEmail({ clientName: p.client_name, clientEmail: p.client_email, title: p.title, links }));
  if (!err) await sql`update client_projects set review_requested_at = now() where id = ${id}`;

  refresh(id);
  redirect(`/dashboard/clients/${id}?review=${err ? `failed&reason=${encodeURIComponent(err.slice(0, 300))}` : "sent"}`);
}

export async function setStage(fd: FormData) {
  const { sql } = await requireAdmin();
  const id = text(fd, "id");
  const stage = text(fd, "stage");
  if (isUuid(id) && STAGES.includes(stage)) await sql`update client_projects set stage = ${stage} where id = ${id}`;
  refresh(id);
}

// ---------------------------------------------------------------------------
// Milestones
// ---------------------------------------------------------------------------

export async function addMilestone(_prev: ClientFormState, fd: FormData): Promise<ClientFormState> {
  const { sql } = await requireAdmin();
  const projectId = text(fd, "project_id");
  const title = text(fd, "title");
  if (!isUuid(projectId)) return { error: "Invalid project." };
  if (!title) return { error: "Give the milestone a title." };
  await sql`
    insert into milestones (project_id, title, description, due_date, sort_order)
    values (${projectId}, ${title}, ${text(fd, "description")}, ${day(fd, "due_date")},
            coalesce((select max(sort_order) + 1 from milestones where project_id = ${projectId}), 0))`;
  refresh(projectId);
  return { notice: "Milestone added." };
}

export async function setMilestoneStatus(fd: FormData) {
  const { sql } = await requireAdmin();
  const id = text(fd, "id");
  const status = text(fd, "status") as Milestone["status"];
  if (!isUuid(id) || !["upcoming", "in_progress", "done"].includes(status)) return;
  const [row] = await sql`
    update milestones set status = ${status},
      completed_at = case when ${status} = 'done' then coalesce(completed_at, now()) else null end
    where id = ${id} returning project_id`;
  refresh(row?.project_id);
}

export async function moveMilestone(fd: FormData) {
  const { sql } = await requireAdmin();
  const id = text(fd, "id");
  const dir = text(fd, "dir") === "up" ? -1 : 1;
  if (!isUuid(id)) return;
  const [m] = await sql`select project_id from milestones where id = ${id}`;
  if (!m) return;
  const list = await sql`select id from milestones where project_id = ${m.project_id} order by sort_order, created_at`;
  const ids = list.map((r) => r.id as string);
  const i = ids.indexOf(id);
  const j = i + dir;
  if (j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  for (const [n, mid] of ids.entries()) await sql`update milestones set sort_order = ${n} where id = ${mid}`;
  refresh(m.project_id);
}

export async function deleteMilestone(fd: FormData) {
  const { sql } = await requireAdmin();
  const id = text(fd, "id");
  if (!isUuid(id)) return;
  const [row] = await sql`delete from milestones where id = ${id} returning project_id`;
  refresh(row?.project_id);
}

// ---------------------------------------------------------------------------
// Progress updates
// ---------------------------------------------------------------------------

export async function postUpdate(_prev: ClientFormState, fd: FormData): Promise<ClientFormState> {
  const { sql } = await requireAdmin();
  const projectId = text(fd, "project_id");
  const body = text(fd, "body");
  if (!isUuid(projectId)) return { error: "Invalid project." };
  if (body.length < 3) return { error: "Write the update first." };

  await sql`insert into project_updates (project_id, body) values (${projectId}, ${body})`;
  // Touch the project so "last updated" reflects the new post.
  await sql`update client_projects set updated_at = now() where id = ${projectId}`;
  refresh(projectId);

  if (fd.get("notify") !== "on") return { notice: "Update posted." };

  const [p] = await sql`select client_name, client_email, title, stage, status from client_projects where id = ${projectId}`;
  const ms = await sql`select status from milestones where project_id = ${projectId}`;
  const err = await sendEmail(
    clientUpdateEmail({
      clientName: p.client_name,
      clientEmail: p.client_email,
      title: p.title,
      projectId,
      body,
      stageLabel: stageLabel(p.stage as Stage),
      progress: progressOf(p.stage as Stage, ms as Pick<Milestone, "status">[], p.status),
    }),
  );
  return err ? { notice: "Update posted.", error: `The client email didn't send: ${err}` } : { notice: `Update posted and emailed to ${p.client_email}.` };
}

export async function deleteUpdate(fd: FormData) {
  const { sql } = await requireAdmin();
  const id = text(fd, "id");
  if (!isUuid(id)) return;
  const [row] = await sql`delete from project_updates where id = ${id} returning project_id`;
  refresh(row?.project_id);
}
