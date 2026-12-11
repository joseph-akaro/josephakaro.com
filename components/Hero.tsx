import Image from "next/image";
import Link from "next/link";
import { Linkedin, Github, Youtube } from "@boxicons/react";
import { Sparkles } from "lucide-react";
import { canOptimize, getProfile } from "@/lib/profile";
import { GetInTouch } from "./site/Shared";

export default async function Hero() {
  const p = await getProfile();
  const links = [
    { href: p.linkedin, label: "LinkedIn", Icon: Linkedin },
    { href: p.github, label: "GitHub", Icon: Github },
    { href: p.youtube, label: "YouTube", Icon: Youtube },
  ].filter((l) => l.href);

  return (
    <section className="relative isolate overflow-hidden pt-28 sm:pt-32">
      <div className="glow-top pointer-events-none absolute inset-0 -z-10" />

      <div className="mx-auto flex max-w-7xl flex-col items-center px-6 text-center sm:px-10">
        {p.badge && (
          <span className="inline-flex items-center gap-2 rounded-full border border-black/5 bg-white/70 px-4 py-1.5 text-xs text-ink/80 shadow-sm backdrop-blur">
            <Sparkles className="size-3.5 text-lime-600" />
            {p.badge}
          </span>
        )}

        <h1 className="relative z-10 mt-6 text-5xl leading-[0.95] tracking-tight text-ink sm:text-8xl">
          {p.greeting}
        </h1>
        <p className="relative z-10 font-serif text-6xl italic leading-[0.95] text-ink sm:text-9xl">
          {p.title}
        </p>

        {/* Portrait sits behind the title and fades into the page */}
        <div className="relative -mt-6 h-[340px] w-[260px] sm:-mt-14 sm:h-[480px] sm:w-[360px]">
          <Image
            src={p.photoUrl}
            alt={p.name}
            fill
            priority
            unoptimized={!canOptimize(p.photoUrl)}
            sizes="(min-width: 640px) 360px, 260px"
            className="object-cover object-[50%_30%] grayscale contrast-110 [mask-image:radial-gradient(ellipse_50%_55%_at_50%_45%,black_55%,transparent_100%)]"
          />
        </div>
      </div>

      {/* Bottom row: availability on the left, pitch + CTA on the right */}
      <div className="relative z-10 mx-auto -mt-28 flex max-w-7xl flex-col items-center gap-8 px-6 pb-14 sm:-mt-40 sm:flex-row sm:items-end sm:justify-between sm:px-10">
        <div className="flex flex-col items-center gap-5 sm:items-start">
          {p.available && (
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs text-ink shadow-md">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-lime-500 opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-lime-500" />
              </span>
              {p.availabilityText}
            </span>
          )}
          {links.length > 0 && (
            <div className="flex items-center gap-3 text-ink/70">
              <span className="text-sm">Follow me</span>
              {links.map(({ href, label, Icon }) => (
                <Link key={label} href={href} aria-label={label} target="_blank" rel="noopener noreferrer" className="hover:text-ink"><Icon /></Link>
              ))}
            </div>
          )}
        </div>

        <div className="flex max-w-sm flex-col items-center gap-5 text-center sm:items-end sm:text-right">
          <p className="text-sm leading-relaxed text-ink/70">{p.tagline}</p>
          <GetInTouch />
        </div>
      </div>
    </section>
  );
}
