import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { ImageResponse } from "next/og";
import type { Profile } from "@/lib/profile";
import { brandFonts } from "./fonts";

/* Brand tokens, matching globals.css (lime = oklch(0.89 0.21 128), ink = oklch(0.16 0 0)). */
const lime = "#b2f340";
const ink = "#0d0d0d";
const paper = "#fafaf9";
const muted = "rgba(13,13,13,0.56)";
const sans = "Urbanist";
const serif = "Instrument Serif";

export const assetKinds = {
  preview: { width: 1200, height: 630, label: "Link preview", use: "Shown when josephakaro.com is shared on LinkedIn, X, WhatsApp or Slack." },
  "linkedin-banner": { width: 1584, height: 396, label: "LinkedIn banner", use: "LinkedIn → your profile → pencil on the cover image. Text sits right, clear of your photo." },
  "x-header": { width: 1500, height: 500, label: "X / Twitter header", use: "X → Edit profile → header. Text sits right, clear of your avatar." },
  avatar: { width: 800, height: 800, label: "Profile photo", use: "A square, face-centred crop for LinkedIn, X, GitHub and YouTube." },
  "post-landscape": { width: 1200, height: 630, label: "Landscape", use: "LinkedIn or X image post, and the link preview for the post." },
  "post-square": { width: 1080, height: 1080, label: "Square", use: "LinkedIn, Instagram or Facebook feed." },
  "project-landscape": { width: 1200, height: 630, label: "Landscape", use: "LinkedIn or X image post, and the link preview for the project." },
  "project-square": { width: 1080, height: 1080, label: "Square", use: "LinkedIn, Instagram or Facebook feed." },
} as const;

export type AssetKind = keyof typeof assetKinds;

export type Article = {
  kicker: string;
  title: string;
  summary: string;
  tags: string[];
  /** Where it lives, shown as "josephakaro.com/…". */
  path: string;
};

const DEFAULT_PHOTO = "/Joseph-Akaro.png";
const mime: Record<string, string> = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp" };

/** The renderer needs bytes or an absolute URL; local files are inlined. The default photo uses its lighter copy. */
async function photoSrc(url: string, origin: string) {
  const path = url === DEFAULT_PHOTO ? "/joseph-akaro-portrait.jpg" : url;
  if (/^https?:\/\//.test(path)) return path;
  try {
    const data = await readFile(join(process.cwd(), "public", path));
    return `data:${mime[extname(path).toLowerCase()] ?? "image/jpeg"};base64,${data.toString("base64")}`;
  } catch {
    return `${origin}${path}`;
  }
}

type Photo = { src: string; isDefault: boolean };

/**
 * A photo cropped to w×h. The default portrait is framed on the face (its face sits off-centre and small);
 * any other photo is centre-cropped.
 */
function Crop({ photo, w, h, radius }: { photo: Photo; w: number; h: number; radius: number }) {
  // Face-framing measured on the default portrait, as fractions of a square crop's side.
  const side = Math.max(w, h);
  const img = photo.isDefault
    ? { position: "absolute" as const, left: (w - side) / 2 - 0.1125 * side, top: (h - side) / 2 - 0.294 * side, width: 1.225 * side, height: 1.7325 * side }
    : { width: w, height: h, objectFit: "cover" as const, objectPosition: "50% 30%" };
  return (
    <div style={{ display: "flex", position: "relative", width: w, height: h, borderRadius: radius, overflow: "hidden", background: "#e7e5e4" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photo.src} alt="" style={img} />
    </div>
  );
}

/** The tagline's opening phrase, e.g. "Building clean, scalable, and reliable digital solutions". */
const headline = (p: Profile) => p.tagline.split(/ — | - |\. /)[0].replace(/\.$/, "");

/** Lime light from one point. Sized in pixels: percentages would shrink it to the padded content box. */
function Glow({ w, h, at = "50% 0%", strength = 0.6 }: { w: number; h: number; at?: string; strength?: number }) {
  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: w,
        height: h,
        display: "flex",
        backgroundImage: `radial-gradient(circle at ${at}, rgba(178,243,64,${strength}), rgba(178,243,64,0) 62%)`,
      }}
    />
  );
}

function Pill({ children, dark = false, size = 20 }: { children: string; dark?: boolean; size?: number }) {
  return (
    <div
      style={{
        display: "flex",
        padding: `${size * 0.4}px ${size * 0.9}px`,
        borderRadius: 999,
        fontSize: size,
        fontWeight: 500,
        color: dark ? "rgba(255,255,255,0.85)" : ink,
        background: dark ? "rgba(255,255,255,0.08)" : "rgba(13,13,13,0.05)",
        border: dark ? "1px solid rgba(255,255,255,0.14)" : "1px solid rgba(13,13,13,0.08)",
      }}
    >
      {children}
    </div>
  );
}

function Face({ photo, size, ring }: { photo: Photo; size: number; ring?: string }) {
  return (
    <div style={{ display: "flex", borderRadius: 999, ...(ring ? { border: `3px solid ${ring}` } : {}) }}>
      <Crop photo={photo} w={size} h={size} radius={999} />
    </div>
  );
}

/* ---------- Profile assets ---------- */

function Preview({ p, photo }: { p: Profile; photo: Photo }) {
  return (
    <div style={{ display: "flex", width: "100%", height: "100%", background: paper, fontFamily: sans, color: ink, position: "relative" }}>
      <Glow w={1200} h={630} at="30% 0%" />
      <div style={{ display: "flex", flex: 1, flexDirection: "column", justifyContent: "space-between", padding: "64px 0 60px 72px" }}>
        <div style={{ display: "flex" }}>
          {p.available && (
            <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 20px", borderRadius: 999, background: "white", border: "1px solid rgba(13,13,13,0.08)", fontSize: 22 }}>
              <div style={{ width: 12, height: 12, borderRadius: 999, background: "#22c55e" }} />
              {p.availabilityText}
            </div>
          )}
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontFamily: serif, fontStyle: "italic", fontSize: 112, lineHeight: 1 }}>{p.name}</div>
          <div style={{ marginTop: 18, fontSize: 32, fontWeight: 500 }}>{p.caption || p.title}</div>
          <div style={{ marginTop: 16, fontSize: 24, lineHeight: 1.4, color: muted, maxWidth: 600 }}>{`${headline(p)}.`}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 24, fontWeight: 600 }}>
          <div style={{ width: 28, height: 28, borderRadius: 999, background: lime }} />
          josephakaro.com
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", padding: "56px 64px 56px 24px" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.src} width={400} height={518} alt="" style={{ width: 400, height: 518, borderRadius: 40, objectFit: "cover", objectPosition: "50% 35%" }} />
      </div>
    </div>
  );
}

function Banner({ p, width, height }: { p: Profile; width: number; height: number }) {
  const scale = height / 396;
  return (
    <div style={{ display: "flex", width: "100%", height: "100%", background: ink, fontFamily: sans, color: "white", position: "relative" }}>
      <Glow w={width} h={height} at="100% 100%" strength={0.45} />
      <Glow w={width} h={height} at="0% 0%" strength={0.14} />
      {/* Left ~30% stays quiet: LinkedIn and X put the profile photo there. */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "flex-end",
          textAlign: "right",
          marginLeft: width * 0.3,
          width: width * 0.7,
          padding: `0 ${72 * scale}px`,
        }}
      >
        <div style={{ fontSize: 18 * scale, letterSpacing: 3 * scale, textTransform: "uppercase", color: lime, fontWeight: 600 }}>
          {p.caption || p.title}
        </div>
        <div style={{ marginTop: 14 * scale, fontFamily: serif, fontStyle: "italic", fontSize: 58 * scale, lineHeight: 1.05, maxWidth: width * 0.6 }}>
          {`${headline(p)}.`}
        </div>
        <div style={{ display: "flex", gap: 10 * scale, marginTop: 24 * scale }}>
          {p.focus.slice(0, 4).map((f) => (
            <Pill key={f.role} dark size={17 * scale}>{f.role}</Pill>
          ))}
        </div>
        <div style={{ marginTop: 20 * scale, fontSize: 20 * scale, fontWeight: 600, color: "rgba(255,255,255,0.7)" }}>josephakaro.com</div>
      </div>
    </div>
  );
}

function Avatar({ photo }: { photo: Photo }) {
  return <Crop photo={photo} w={800} h={800} radius={0} />;
}

/* ---------- Post and project cards ---------- */

function titleSize(title: string, sizes: [number, number, number]) {
  return title.length <= 38 ? sizes[0] : title.length <= 70 ? sizes[1] : sizes[2];
}

function Landscape({ a, p, photo }: { a: Article; p: Profile; photo: Photo }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", background: paper, fontFamily: sans, color: ink, position: "relative", padding: "60px 72px" }}>
      <Glow w={1200} h={630} at="90% 0%" strength={0.5} />
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <Face photo={photo} size={60} />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 26, fontWeight: 600 }}>{p.name}</div>
          <div style={{ fontSize: 20, color: muted }}>{`josephakaro.com${a.path}`}</div>
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center" }}>
        <div style={{ fontSize: 20, letterSpacing: 3, textTransform: "uppercase", color: muted, fontWeight: 600 }}>{a.kicker}</div>
        <div style={{ marginTop: 16, fontSize: titleSize(a.title, [72, 60, 50]), fontWeight: 600, lineHeight: 1.08, letterSpacing: -1.5, maxWidth: 1000, display: "block", lineClamp: 3 }}>
          {a.title}
        </div>
        {a.summary && (
          <div style={{ marginTop: 20, fontFamily: serif, fontStyle: "italic", fontSize: 32, lineHeight: 1.25, color: muted, maxWidth: 960, display: "block", lineClamp: 2 }}>
            {a.summary}
          </div>
        )}
      </div>
      <div style={{ display: "flex", gap: 10 }}>
        {a.tags.slice(0, 5).map((t) => (
          <Pill key={t}>{t}</Pill>
        ))}
      </div>
    </div>
  );
}

function Square({ a, p, photo }: { a: Article; p: Profile; photo: Photo }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", background: ink, fontFamily: sans, color: "white", position: "relative", padding: 84 }}>
      <Glow w={1080} h={1080} at="0% 100%" strength={0.3} />
      <div style={{ display: "flex" }}>
        <div style={{ display: "flex", padding: "12px 24px", borderRadius: 999, background: lime, color: ink, fontSize: 26, fontWeight: 600 }}>{a.kicker}</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center" }}>
        <div style={{ fontSize: titleSize(a.title, [104, 86, 70]), fontWeight: 600, lineHeight: 1.04, letterSpacing: -2, display: "block", lineClamp: 4 }}>{a.title}</div>
        {a.summary && (
          <div style={{ marginTop: 32, fontFamily: serif, fontStyle: "italic", fontSize: 42, lineHeight: 1.25, color: "rgba(255,255,255,0.68)", display: "block", lineClamp: 3 }}>
            {a.summary}
          </div>
        )}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <Face photo={photo} size={84} ring={lime} />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 32, fontWeight: 600 }}>{p.name}</div>
          <div style={{ fontSize: 26, color: "rgba(255,255,255,0.6)" }}>{`josephakaro.com${a.path}`}</div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Render ---------- */

export async function renderAsset(
  kind: AssetKind,
  { profile, article, origin, headers }: { profile: Profile; article?: Article; origin: string; headers?: Record<string, string> },
) {
  const { width, height } = assetKinds[kind];
  const photo: Photo = { src: await photoSrc(profile.photoUrl, origin), isDefault: profile.photoUrl === DEFAULT_PHOTO };

  let node: React.ReactElement;
  switch (kind) {
    case "preview":
      node = <Preview p={profile} photo={photo} />;
      break;
    case "linkedin-banner":
    case "x-header":
      node = <Banner p={profile} width={width} height={height} />;
      break;
    case "avatar":
      node = <Avatar photo={photo} />;
      break;
    case "post-landscape":
    case "project-landscape":
      node = <Landscape a={article!} p={profile} photo={photo} />;
      break;
    case "post-square":
    case "project-square":
      node = <Square a={article!} p={profile} photo={photo} />;
      break;
  }

  return new ImageResponse(node, { width, height, fonts: await brandFonts(), headers });
}

export function articleFromPost(post: { title: string; excerpt: string; tags: string[]; slug: string; content: string }, minutes: number): Article {
  return { kicker: `Blog · ${minutes} min read`, title: post.title, summary: post.excerpt, tags: post.tags, path: `/blog/${post.slug}` };
}

export function articleFromProject(project: { title: string; summary: string; slug: string; stack: string[]; tags: string[]; role: string | null }): Article {
  return {
    kicker: project.role ? `Project · ${project.role}` : "Project",
    title: project.title,
    summary: project.summary,
    tags: project.stack.length ? project.stack : project.tags,
    path: `/projects/${project.slug}`,
  };
}
