import { getSql } from "@/lib/db";

export type Package = {
  name: string;
  tagline: string;
  /** Free text, e.g. "From $1,500" or "$300 / month". Empty shows "Fixed price, quoted after a free call". */
  price: string;
  duration: string;
  includes: string[];
  /** Drawn dark and labelled, to steer buyers to it. */
  highlight: boolean;
  cta: string;
};

export type Audience = { title: string; detail: string };
export type Faq = { q: string; a: string };

export type Services = {
  headline: string;
  intro: string;
  audiences: Audience[];
  packages: Package[];
  highlightLabel: string;
  faqs: Faq[];
};

export const defaultServices: Services = {
  headline: "The systems your programmes and products run on.",
  intro:
    "I design and build backend systems, dashboards and integrations for NGOs, research programmes and growing businesses across East Africa. Fixed scope, fixed price, and a private portal where you can follow every step.",
  audiences: [
    { title: "NGOs & research programmes", detail: "Data collection, reporting dashboards and internal tools that replace spreadsheet chaos. Built by someone who coordinates research himself." },
    { title: "Fintech & startups", detail: "Payment integrations, APIs and scalable backends, built for the realities of the East African market." },
    { title: "Schools & organisations", detail: "Websites with admissions, records and admin dashboards your team can actually run." },
  ],
  packages: [
    {
      name: "Systems Audit",
      tagline: "A clear plan before you spend on a build.",
      price: "",
      duration: "1–2 weeks",
      includes: [
        "Review of your current tools, data flow and reporting",
        "Conversations with the people who use them",
        "Risks, quick wins and a recommended architecture",
        "Written plan with scope, timeline and cost",
        "Fee credited against the Build if you go ahead",
      ],
      highlight: false,
      cta: "Book an Audit",
    },
    {
      name: "Build",
      tagline: "Your system, designed, built and launched.",
      price: "",
      duration: "Typically 4–12 weeks",
      includes: [
        "Fixed scope and fixed price, agreed up front",
        "Backend, APIs, dashboards and integrations",
        "Private client portal: milestones, stage and updates",
        "Testing, deployment and handover documentation",
        "30 days of fixes after launch",
      ],
      highlight: true,
      cta: "Discuss a Build",
    },
    {
      name: "Care Plan",
      tagline: "Keep it fast, secure and improving.",
      price: "",
      duration: "Monthly, cancel anytime",
      includes: [
        "Hosting, monitoring and backups",
        "Security updates and bug fixes",
        "Small improvements every month",
        "Priority response when something breaks",
      ],
      highlight: false,
      cta: "Ask about Care",
    },
  ],
  highlightLabel: "Core service",
  faqs: [
    { q: "Why start with an Audit?", a: "It fixes the scope before money is committed to a build, so the price you agree is the price you pay. If you go ahead, the Audit fee is credited against the Build." },
    { q: "How do you price a Build?", a: "By scope and the value of the problem it solves, not by the hour. You get one fixed price in the proposal, split into milestone payments." },
    { q: "How will I know how the project is going?", a: "You get your own login to a private project portal showing the current stage, milestones and my written updates. No chasing for news." },
    { q: "Do you work with teams outside East Africa?", a: "Yes. I work remotely with organisations anywhere, and know the East African context well when that matters." },
  ],
};

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const list = <T,>(v: unknown, map: (o: Record<string, unknown>) => T | null, max: number): T[] | null =>
  Array.isArray(v) ? v.map((x) => map((x ?? {}) as Record<string, unknown>)).filter((x): x is T => x !== null).slice(0, max) : null;

/** Coerces untrusted JSON into Services; missing parts fall back to the defaults. */
export function normalizeServices(input: unknown): Services {
  const d = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  return {
    headline: str(d.headline, 160) || defaultServices.headline,
    intro: str(d.intro, 600) || defaultServices.intro,
    highlightLabel: "highlightLabel" in d ? str(d.highlightLabel, 40) : defaultServices.highlightLabel,
    audiences: list(d.audiences, (o) => (str(o.title, 80) ? { title: str(o.title, 80), detail: str(o.detail, 300) } : null), 6) ?? defaultServices.audiences,
    packages:
      list(
        d.packages,
        (o) =>
          str(o.name, 60)
            ? {
                name: str(o.name, 60),
                tagline: str(o.tagline, 160),
                price: str(o.price, 60),
                duration: str(o.duration, 60),
                includes: Array.isArray(o.includes) ? o.includes.map((x) => str(x, 160)).filter(Boolean).slice(0, 10) : [],
                highlight: o.highlight === true,
                cta: str(o.cta, 40) || "Get in touch",
              }
            : null,
        4,
      ) ?? defaultServices.packages,
    faqs: list(d.faqs, (o) => (str(o.q, 160) ? { q: str(o.q, 160), a: str(o.a, 800) } : null), 10) ?? defaultServices.faqs,
  };
}

/** Stored inside the profile row, under data.services. */
export async function getServices(): Promise<Services> {
  const sql = getSql();
  if (!sql) return defaultServices;
  try {
    const [row] = await sql`select data->'services' as services from profile where id = 1`;
    return normalizeServices(row?.services ?? {});
  } catch (e) {
    console.error("getServices failed:", (e as Error).message);
    return defaultServices;
  }
}
