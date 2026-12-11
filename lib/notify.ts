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

function siteUrl() {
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
