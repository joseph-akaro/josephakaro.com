"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { sendInquiryAlert } from "@/lib/notify";
import { getSql } from "@/lib/db";
import { form as options } from "@/lib/site";

export type InquiryInput = {
  name: string;
  email: string;
  phone: string;
  type: string;
  description: string;
  budget: string;
  timeline: string;
  referenceLink: string;
  /** First-touch channel remembered in the browser: utm_source, referring site or "direct". */
  source?: string;
  /** Honeypot: hidden from people, often filled by bots. */
  website: string;
  /** ms since the form opened; instant submissions are bots. */
  elapsed: number;
};

export type InquiryResult =
  | { ok: true; reference: string; name: string }
  | { ok: false; error: string; field?: keyof InquiryInput };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const clip = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);

export async function submitInquiry(raw: InquiryInput): Promise<InquiryResult> {
  const input = {
    name: clip(raw.name, 120),
    email: clip(raw.email, 200).toLowerCase(),
    phone: clip(raw.phone, 40),
    type: clip(raw.type, 60),
    description: clip(raw.description, 4000),
    budget: clip(raw.budget, 60),
    timeline: clip(raw.timeline, 60),
    referenceLink: clip(raw.referenceLink, 500),
    source: clip(raw.source, 80).toLowerCase().replace(/[^a-z0-9._ -]/g, ""),
  };

  // Bots: pretend success so they don't retry, but store nothing.
  if (raw.website || Number(raw.elapsed) < 3000) {
    return { ok: true, reference: "AK-" + Math.random().toString(36).slice(2, 8).toUpperCase(), name: input.name };
  }

  if (!options.type.includes(input.type)) return { ok: false, error: "Pick what you need help with.", field: "type" };
  if (input.description.length < 20) return { ok: false, error: "Tell me a little more — at least a sentence or two.", field: "description" };
  if (input.referenceLink && !/^https?:\/\//i.test(input.referenceLink)) {
    return { ok: false, error: "Reference links should start with https://", field: "referenceLink" };
  }
  if (input.budget && !options.budget.includes(input.budget)) return { ok: false, error: "Pick a budget range.", field: "budget" };
  if (input.timeline && !options.timeline.includes(input.timeline)) return { ok: false, error: "Pick a timeline.", field: "timeline" };
  if (input.name.length < 2) return { ok: false, error: "What should I call you?", field: "name" };
  if (!EMAIL.test(input.email)) return { ok: false, error: "That email doesn't look right.", field: "email" };

  const sql = getSql();
  if (!sql) return { ok: false, error: "The form isn't connected yet — please email info@josephakaro.com instead." };

  try {
    const [recent] = await sql`
      select count(*)::int as n from inquiries
      where lower(email) = ${input.email} and created_at > now() - interval '2 minutes'`;
    if (recent.n > 0) return { ok: false, error: "Your inquiry already came through — I'll be in touch soon." };

    const [row] = await sql`
      insert into inquiries (name, email, phone, inquiry_type, description, budget, timeline, reference_link, source)
      values (${input.name}, ${input.email}, ${input.phone || null}, ${input.type}, ${input.description},
              ${input.budget || null}, ${input.timeline || null}, ${input.referenceLink || null}, ${input.source || null})
      returning id`;

    const reference = "AK-" + String(row.id).slice(0, 6).toUpperCase();
    // Email the alert after the response is sent, so the visitor never waits on it.
    after(() => sendInquiryAlert({ reference, ...input }));

    revalidatePath("/dashboard", "layout");
    return { ok: true, reference, name: input.name };
  } catch (e) {
    console.error("submitInquiry failed:", (e as Error).message);
    return { ok: false, error: "Something went wrong sending your inquiry. Please try again, or email info@josephakaro.com." };
  }
}
