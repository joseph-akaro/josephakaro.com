import { getSql } from "@/lib/db";

export type Role = {
  role: string;
  org: string;
  since: string;
  text: string;
  tags: string[];
  built: { name: string; detail: string }[];
};

export type FocusArea = { role: string; detail: string };

export type Profile = {
  name: string;
  greeting: string;
  title: string;
  badge: string;
  tagline: string;
  photoUrl: string;
  available: boolean;
  availabilityText: string;
  caption: string;
  bio: string;
  currentlyIntro: string;
  email: string;
  location: string;
  linkedin: string;
  github: string;
  youtube: string;
  /** Where clients leave a review — your Google Business Profile "write a review" link and Trustpilot page. */
  googleReviewUrl: string;
  trustpilotUrl: string;
  roles: Role[];
  focus: FocusArea[];
};

/** What the homepage showed before the profile was editable; also fills any field left empty. */
export const defaultProfile: Profile = {
  name: "Joseph Akaro",
  greeting: "Hi, I'm Joseph",
  title: "Software Engineer",
  badge: "Software Engineer · Research Coordinator at OneHope",
  tagline:
    "Building clean, scalable, and reliable digital solutions — full-stack development, WordPress engineering, API integrations, and open-source projects for businesses and developers across East Africa.",
  photoUrl: "/Joseph-Akaro.png",
  available: true,
  availabilityText: "Available for new projects",
  caption: "Software Engineer · Research Coordinator",
  bio:
    "I'm a passionate software engineer focused on building clean, scalable, and reliable digital solutions. My work spans full-stack development, WordPress engineering, API integrations, and open-source projects that empower businesses and developers across East Africa. Today I also serve as Regional Research Coordinator at OneHope Eastern Africa, and as a backend developer in the Digital Ministry Task Force — combining research and engineering to build tools that make a real difference.",
  currentlyIntro:
    "Alongside software engineering, I coordinate research for OneHope in Eastern Africa — and bring that data-driven mindset to the backend systems I build.",
  email: "info@josephakaro.com",
  location: "",
  linkedin: "https://www.linkedin.com/in/josephakaro/",
  github: "https://github.com/joseph-akaro",
  youtube: "https://www.youtube.com/@josephakaro",
  googleReviewUrl: "",
  trustpilotUrl: "",
  roles: [
    {
      role: "Regional Research Coordinator",
      org: "OneHope · Eastern Africa",
      since: "2021 → Now",
      text: "Coordinating research across the Eastern Africa region — working with partners and field teams to gather reliable data and turn it into insights that shape programmes for children and youth.",
      tags: ["Research", "Data", "Partnerships", "Eastern Africa"],
      built: [],
    },
    {
      role: "Backend Developer",
      org: "Digital Ministry Task Force · Sub-working group",
      since: "Now",
      text: "Designing and building the backend services, APIs and data layer behind the task force's digital ministry tools.",
      tags: ["Backend", "APIs", "Databases"],
      built: [
        { name: "Baobab", detail: "Internal tool" },
        { name: "FOCU App", detail: "Community web & mobile app for university students" },
      ],
    },
  ],
  focus: [
    { role: "Full-Stack Dev", detail: "End-to-end web applications" },
    { role: "WordPress Engineering", detail: "Custom themes & plugins" },
    { role: "API Integrations", detail: "Robust, documented APIs" },
    { role: "Open Source", detail: "Tools for the dev community" },
  ],
};

const str = (v: unknown, max = 2000) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const strList = (v: unknown) => (Array.isArray(v) ? v.map((x) => str(x, 60)).filter(Boolean).slice(0, 12) : []);

/** Coerces untrusted JSON (from the DB or the editor) into a valid Profile. Empty text fields fall back to defaults. */
export function normalizeProfile(input: unknown): Profile {
  const d = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const text = (key: keyof Profile, max?: number) => str(d[key], max) || (defaultProfile[key] as string);
  // Optional fields may be cleared on purpose.
  const optional = (key: keyof Profile, max?: number) => (key in d ? str(d[key], max) : (defaultProfile[key] as string));

  const roles = Array.isArray(d.roles)
    ? d.roles
        .map((r): Role => {
          const o = (r ?? {}) as Record<string, unknown>;
          return {
            role: str(o.role, 120),
            org: str(o.org, 160),
            since: str(o.since, 40),
            text: str(o.text, 800),
            tags: strList(o.tags),
            built: Array.isArray(o.built)
              ? o.built
                  .map((b) => ({ name: str((b as Record<string, unknown>)?.name, 80), detail: str((b as Record<string, unknown>)?.detail, 160) }))
                  .filter((b) => b.name)
                  .slice(0, 8)
              : [],
          };
        })
        .filter((r) => r.role)
        .slice(0, 6)
    : defaultProfile.roles;

  const focus = Array.isArray(d.focus)
    ? d.focus
        .map((f) => ({ role: str((f as Record<string, unknown>)?.role, 80), detail: str((f as Record<string, unknown>)?.detail, 160) }))
        .filter((f) => f.role)
        .slice(0, 10)
    : defaultProfile.focus;

  return {
    name: text("name", 80),
    greeting: text("greeting", 80),
    title: text("title", 60),
    badge: optional("badge", 120),
    tagline: text("tagline", 400),
    photoUrl: text("photoUrl", 500),
    available: typeof d.available === "boolean" ? d.available : defaultProfile.available,
    availabilityText: text("availabilityText", 80),
    caption: optional("caption", 120),
    bio: text("bio", 2000),
    currentlyIntro: optional("currentlyIntro", 400),
    email: optional("email", 200),
    location: optional("location", 80),
    linkedin: optional("linkedin", 300),
    github: optional("github", 300),
    youtube: optional("youtube", 300),
    googleReviewUrl: optional("googleReviewUrl", 500),
    trustpilotUrl: optional("trustpilotUrl", 500),
    roles,
    focus,
  };
}

/** The live profile, falling back to the defaults if the database isn't reachable. */
export async function getProfile(): Promise<Profile> {
  const sql = getSql();
  if (!sql) return defaultProfile;
  try {
    const [row] = await sql`select data from profile where id = 1`;
    return normalizeProfile(row?.data ?? {});
  } catch (e) {
    console.error("getProfile failed:", (e as Error).message);
    return defaultProfile;
  }
}

/** next/image only optimizes local files and the Neon storage bucket (see next.config.ts); other hosts load as-is. */
export function canOptimize(url: string) {
  if (url.startsWith("/")) return true;
  const storage = process.env.AWS_ENDPOINT_URL_S3;
  if (!storage) return false;
  try {
    return new URL(url).hostname === new URL(storage).hostname;
  } catch {
    return false;
  }
}
