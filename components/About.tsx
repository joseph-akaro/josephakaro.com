import Image from "next/image";
import Link from "next/link";
import { Linkedin, Github, Youtube } from "@boxicons/react";
import { canOptimize, getProfile } from "@/lib/profile";
import { Kicker, SectionTitle } from "./site/Shared";

/** "Who Am I" block: portrait card on the left, bio + focus list on the right. */
export default async function About() {
  const p = await getProfile();
  const links = [
    { href: p.linkedin, label: "LinkedIn", Icon: Linkedin },
    { href: p.github, label: "GitHub", Icon: Github },
    { href: p.youtube, label: "YouTube", Icon: Youtube },
  ].filter((l) => l.href);
  // The compact rows show the organisation's main name: "Digital Ministry Task Force · Sub-working group" → "Digital Ministry Task Force".
  const rows = p.roles.map((r) => ({ role: r.role, org: r.org.split(" · ")[0], when: r.since }));

  return (
    <section className="mx-auto max-w-7xl px-6 py-20 sm:px-10">
      <div className="text-center">
        <Kicker>Who Am I</Kicker>
        <SectionTitle className="mt-2">
          Crafting Digital <span className="text-ink/35">Experiences</span>
        </SectionTitle>
      </div>

      <div className="mt-14 grid gap-10 md:grid-cols-2">
        <div>
          <div className="relative aspect-[4/3] -rotate-1 overflow-hidden rounded-3xl border-[6px] border-white bg-ink shadow-[0_20px_50px_-20px_rgb(0_0_0/0.4)]">
            <Image
              src={p.photoUrl}
              alt={p.name}
              fill
              unoptimized={!canOptimize(p.photoUrl)}
              sizes="(min-width: 768px) 50vw, 100vw"
              className="object-cover object-[50%_35%] grayscale"
            />
          </div>
          <div className="mt-5 flex items-center justify-between px-1">
            <div className="flex gap-3 text-ink/70">
              {links.map(({ href, label, Icon }) => (
                <Link key={label} href={href} aria-label={label} target="_blank" rel="noopener noreferrer" className="hover:text-ink"><Icon /></Link>
              ))}
            </div>
            <div className="text-right">
              <p className="text-sm text-ink">{p.name}</p>
              {(p.caption || p.location) && <p className="text-xs text-ink/50">{[p.caption, p.location].filter(Boolean).join(" · ")}</p>}
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-10">
          <p className="whitespace-pre-line text-base leading-relaxed text-ink/70">{p.bio}</p>

          <ul className="border-l border-black/10 pl-6">
            {rows.map((r) => (
              <li key={`${r.role}-${r.org}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 border-b border-black/10 py-4 text-sm lg:grid-cols-[minmax(0,1fr)_11rem_5.5rem]">
                <span className="text-ink">{r.role}</span>
                <span className="order-3 col-span-2 text-ink/50 lg:order-none lg:col-span-1">{r.org}</span>
                <span className="whitespace-nowrap text-right text-ink">{r.when}</span>
              </li>
            ))}
            {p.focus.map((f) => (
              <li key={f.role} className="flex items-center justify-between gap-4 border-b border-black/10 py-4 text-sm">
                <span className="text-ink">{f.role}</span>
                <span className="text-right text-ink/50">{f.detail}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
