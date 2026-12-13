// Email alerts for new inquiries, sent through Resend's HTTP API (https://resend.com).
// Needs RESEND_API_KEY. Without it, alerts are skipped and inquiries still save.

export type InquiryAlert = {
  reference: string;
  name: string;
  email: string;
  phone: string;
  type: string;
  description: string;
  budget: string;
  timeline: string;
  referenceLink: string;
};

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function siteUrl() {
  const url = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
  return url.replace(/\/$/, "");
}

function render(q: InquiryAlert) {
  const rows: [string, string][] = [
    ["Type", q.type],
    ["Budget", q.budget || "—"],
    ["Timeline", q.timeline || "—"],
    ["Email", q.email],
    ["Phone", q.phone || "—"],
    ["Reference link", q.referenceLink || "—"],
  ];
  const inbox = `${siteUrl()}/dashboard/inquiries`;

  const html = `<!doctype html><html><body style="margin:0;background:#f5f5f4;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#111">
  <div style="max-width:560px;margin:0 auto;padding:32px 20px">
    <div style="background:#fff;border-radius:20px;padding:28px;border:1px solid #e7e5e4">
      <p style="margin:0;font-size:13px;color:#78716c">New inquiry · ${esc(q.reference)}</p>
      <h1 style="margin:6px 0 18px;font-size:24px;font-weight:500">${esc(q.name)} <span style="display:inline-block;margin-left:6px;padding:2px 10px;border-radius:999px;background:#d9f99d;font-size:12px;vertical-align:middle">${esc(q.type)}</span></h1>
      <p style="margin:0 0 20px;font-size:15px;line-height:1.6;white-space:pre-line">${esc(q.description)}</p>
      <table style="width:100%;border-collapse:collapse;font-size:14px">
        ${rows.map(([k, v]) => `<tr><td style="padding:8px 0;border-top:1px solid #f0efee;color:#78716c;width:130px">${k}</td><td style="padding:8px 0;border-top:1px solid #f0efee">${esc(v)}</td></tr>`).join("")}
      </table>
      <div style="margin-top:24px">
        <a href="mailto:${esc(q.email)}" style="display:inline-block;background:#111;color:#fff;text-decoration:none;padding:10px 18px;border-radius:999px;font-size:14px">Reply to ${esc(q.name.split(" ")[0])}</a>
        <a href="${esc(inbox)}" style="display:inline-block;margin-left:8px;color:#111;padding:10px 12px;font-size:14px">Open inbox →</a>
      </div>
    </div>
    <p style="text-align:center;font-size:12px;color:#a8a29e;margin-top:16px">Sent by your portfolio's Get In Touch form. Reply to this email to answer ${esc(q.name)} directly.</p>
  </div></body></html>`;

  const text = [
    `New inquiry ${q.reference} from ${q.name}`,
    "",
    q.description,
    "",
    ...rows.map(([k, v]) => `${k}: ${v}`),
    "",
    `Inbox: ${inbox}`,
  ].join("\n");

  return { html, text };
}

/** Emails the site owner about a new inquiry. Never throws: a failed alert must not lose the inquiry. */
export async function sendInquiryAlert(q: InquiryAlert) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.warn("Inquiry alert skipped: RESEND_API_KEY is not set.");
    return;
  }

  const { html, text } = render(q);
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.INQUIRY_FROM_EMAIL || "Portfolio <onboarding@resend.dev>",
        to: (process.env.INQUIRY_NOTIFY_EMAIL || "info@josephakaro.com").split(",").map((s) => s.trim()),
        reply_to: q.email,
        subject: `New inquiry: ${q.type} — ${q.name}`,
        html,
        text,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) console.error("Inquiry alert failed:", res.status, await res.text());
  } catch (e) {
    console.error("Inquiry alert failed:", (e as Error).message);
  }
}

// ---------------------------------------------------------------------------
// Client portal emails
// ---------------------------------------------------------------------------

type Email = { to: string; subject: string; html: string; text: string; replyTo?: string };

/** Sends one email through Resend. Returns an error message instead of throwing. */
export async function sendEmail(e: Email): Promise<string | null> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return "RESEND_API_KEY isn't set on the server that's running the site. Add it to its environment variables and restart or redeploy.";
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.INQUIRY_FROM_EMAIL || "Portfolio <onboarding@resend.dev>",
        to: [e.to],
        reply_to: e.replyTo || process.env.INQUIRY_NOTIFY_EMAIL || undefined,
        subject: e.subject,
        html: e.html,
        text: e.text,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (res.ok) return null;
    const body = await res.text();
    console.error("Email failed:", res.status, body);
    // Resend explains rejections in JSON ({ message }); pass that on so the cause is visible in the backoffice.
    let reason = "";
    try {
      reason = String(JSON.parse(body).message ?? "");
    } catch {}
    return `Resend rejected the email (${res.status})${reason ? `: ${reason}` : "."}`;
  } catch (err) {
    console.error("Email failed:", (err as Error).message);
    return `Couldn't reach Resend: ${(err as Error).message}`;
  }
}

function shell(title: string, bodyHtml: string, cta: { label: string; href: string }) {
  return `<!doctype html><html><body style="margin:0;background:#f5f5f4;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#111">
  <div style="max-width:560px;margin:0 auto;padding:32px 20px">
    <p style="font-family:Georgia,serif;font-style:italic;font-size:20px;margin:0 0 16px">Joseph Akaro</p>
    <div style="background:#fff;border-radius:20px;padding:28px;border:1px solid #e7e5e4">
      <h1 style="margin:0 0 14px;font-size:22px;font-weight:500">${esc(title)}</h1>
      ${bodyHtml}
      <a href="${esc(cta.href)}" style="display:inline-block;margin-top:22px;background:#111;color:#fff;text-decoration:none;padding:11px 20px;border-radius:999px;font-size:14px">${esc(cta.label)}</a>
    </div>
    <p style="text-align:center;font-size:12px;color:#a8a29e;margin-top:16px">Reply to this email any time to reach me directly.</p>
  </div></body></html>`;
}

const para = (t: string) => `<p style="margin:0 0 12px;font-size:15px;line-height:1.6;color:#44403c;white-space:pre-line">${esc(t)}</p>`;

export function clientInviteEmail(p: { clientName: string; clientEmail: string; title: string }) {
  const portal = `${siteUrl()}/portal`;
  const signUp = `${siteUrl()}/auth/sign-up?email=${encodeURIComponent(p.clientEmail)}`;
  const first = p.clientName.split(" ")[0];
  const lines = [
    `Hi ${first},`,
    `Welcome aboard! I've set up a private page where you can follow “${p.title}” — the current development stage, upcoming milestones and my progress updates.`,
    `Create your account with this email address (${p.clientEmail}) to see it. If you already have one, just sign in.`,
  ];
  return {
    to: p.clientEmail,
    subject: `Your project portal is ready — ${p.title}`,
    html: shell(`Your project portal is ready`, lines.map(para).join(""), { label: "Open my project", href: signUp }),
    text: [...lines, "", `Create your account: ${signUp}`, `Portal: ${portal}`].join("\n\n"),
  };
}

export function clientUpdateEmail(p: { clientName: string; clientEmail: string; title: string; projectId: string; body: string; stageLabel: string; progress: number }) {
  const link = `${siteUrl()}/portal/${p.projectId}`;
  const first = p.clientName.split(" ")[0];
  const html =
    para(`Hi ${first}, here's the latest on “${p.title}”.`) +
    `<p style="margin:0 0 14px;font-size:13px;color:#78716c">Stage: <b style="color:#111">${esc(p.stageLabel)}</b> · Progress: <b style="color:#111">${p.progress}%</b></p>` +
    `<div style="border-left:3px solid #a3e635;padding:4px 0 4px 14px;margin:0 0 4px">${para(p.body)}</div>`;
  return {
    to: p.clientEmail,
    subject: `Project update: ${p.title}`,
    html: shell("New project update", html, { label: "View project", href: link }),
    text: `Hi ${first}, here's the latest on "${p.title}" (${p.stageLabel}, ${p.progress}%).\n\n${p.body}\n\nView project: ${link}`,
  };
}

export function reviewRequestEmail(p: { clientName: string; clientEmail: string; title: string; links: { label: string; href: string }[] }) {
  const first = p.clientName.split(" ")[0];
  const lines = [
    `Hi ${first},`,
    `Thank you for trusting me with “${p.title}”. It's been a pleasure working with you.`,
    `If you're happy with the work, would you leave a short review? A few honest sentences about what it was like working together help other clients decide, and it takes about a minute.`,
  ];
  const buttons = p.links
    .map(
      (l, i) =>
        `<a href="${esc(l.href)}" style="display:inline-block;margin:6px 8px 0 0;${i === 0 ? "background:#111;color:#fff" : "background:#fff;color:#111;border:1px solid #d6d3d1"};text-decoration:none;padding:11px 20px;border-radius:999px;font-size:14px">Review on ${esc(l.label)}</a>`,
    )
    .join("");
  const html = `<!doctype html><html><body style="margin:0;background:#f5f5f4;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#111">
  <div style="max-width:560px;margin:0 auto;padding:32px 20px">
    <p style="font-family:Georgia,serif;font-style:italic;font-size:20px;margin:0 0 16px">Joseph Akaro</p>
    <div style="background:#fff;border-radius:20px;padding:28px;border:1px solid #e7e5e4">
      <h1 style="margin:0 0 14px;font-size:22px;font-weight:500">Would you leave a quick review?</h1>
      ${lines.map(para).join("")}
      <div style="margin-top:16px">${buttons}</div>
    </div>
    <p style="text-align:center;font-size:12px;color:#a8a29e;margin-top:16px">Reply to this email any time to reach me directly.</p>
  </div></body></html>`;
  return {
    to: p.clientEmail,
    subject: `Would you leave a quick review? — ${p.title}`,
    html,
    text: [...lines, "", ...p.links.map((l) => `Review on ${l.label}: ${l.href}`)].join("\n\n"),
  };
}
