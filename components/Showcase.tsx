import Image from "next/image";
import {
  NextJs, ReactIcon, Nodejs, Wordpress, TailwindCss, Supabase,
  Postgresql, Firebase, Vercel, Flask, Php, NeonTech,
  Aws, Kubernetes, Gitlab,
} from "@boxicons/react";

const stack = [
  { icon: NextJs, name: "Next.js" },
  { icon: ReactIcon, name: "React" },
  { icon: Nodejs, name: "Node.js" },
  { icon: Wordpress, name: "WordPress" },
  { icon: TailwindCss, name: "Tailwind" },
  { icon: Supabase, name: "Supabase" },
  { icon: Postgresql, name: "PostgreSQL" },
  { icon: Firebase, name: "Firebase" },
  { icon: Vercel, name: "Vercel" },
  { icon: Flask, name: "Flask" },
  { icon: Php, name: "PHP" },
  { icon: NeonTech, name: "Neon" },
  { icon: Aws, name: "AWS" },
  { icon: Kubernetes, name: "Kubernetes" },
  { icon: Gitlab, name: "GitLab" },
];

/** Logo strip + lime-framed collage of recent work. */
export default function Showcase() {
  return (
    <section className="pb-20">
      <div className="relative overflow-hidden border-y border-black/5 py-6 [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
        <div className="flex w-max animate-marquee gap-14">
          {[...stack, ...stack].map(({ icon: Icon, name }, i) => (
            <span key={i} className="flex items-center gap-2 text-lg font-medium text-ink/35" aria-hidden={i >= stack.length}>
              <Icon />
              {name}
            </span>
          ))}
        </div>
      </div>

      <div className="mx-auto mt-14 max-w-7xl px-4 sm:px-10">
        <div className="grid gap-4 rounded-[2rem] bg-lime p-4 sm:grid-cols-5 sm:p-6">
          <div className="relative aspect-[3/2] overflow-hidden rounded-2xl bg-white shadow-lg sm:col-span-3">
            <Image src="/school.png" alt="Bright Future Academy website and dashboard" fill sizes="(min-width: 640px) 60vw, 100vw" className="object-cover" />
          </div>
          <div className="grid gap-4 sm:col-span-2">
            <div className="relative aspect-[2/1] overflow-hidden rounded-2xl bg-white shadow-lg sm:aspect-auto">
              <Image src="/meta.png" alt="Event landing page" fill sizes="(min-width: 640px) 40vw, 100vw" className="object-cover object-left" />
            </div>
            <div className="flex flex-col justify-between rounded-2xl bg-ink p-6 text-white shadow-lg">
              <p className="font-serif text-3xl italic">Seen recent works</p>
              <p className="mt-6 text-sm text-white/60">
                Websites, dashboards and APIs shipped for schools, startups and businesses across East Africa.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
