import {
  Auth0, Css3, Firebase, Flask, Html5, Javascript, MySql, NeonTech, NextJs, Nodejs,
  Php, Postgresql, ReactIcon, Supabase, TailwindCss, Vercel, ViteJs, Wordpress,
  Aws, Gitlab, Kubernetes,
} from "@boxicons/react";
import { Workflow } from "lucide-react";
import { Kicker, SectionTitle } from "./site/Shared";

const groups = [
  {
    title: "Frontend",
    note: "Frameworks & languages",
    items: [
      { icon: NextJs, name: "Next.js" }, { icon: ReactIcon, name: "React" }, { icon: ViteJs, name: "Vite" },
      { icon: Wordpress, name: "WordPress" }, { icon: Html5, name: "HTML" }, { icon: Css3, name: "CSS" },
      { icon: TailwindCss, name: "Tailwind" }, { icon: Javascript, name: "JavaScript" },
    ],
  },
  {
    title: "Backend",
    note: "Frameworks & services",
    items: [
      { icon: Nodejs, name: "Node.js" }, { icon: Flask, name: "Flask" }, { icon: Php, name: "PHP" },
      { icon: Supabase, name: "Supabase" }, { icon: Firebase, name: "Firebase" }, { icon: Auth0, name: "Auth0" },
    ],
  },
  {
    title: "Databases",
    note: "Storage & data",
    items: [
      { icon: MySql, name: "MySQL" }, { icon: Postgresql, name: "PostgreSQL" }, { icon: NeonTech, name: "Neon" },
    ],
  },
  {
    title: "Cloud & DevOps",
    note: "Infrastructure & pipelines",
    items: [
      { icon: Aws, name: "AWS" }, { icon: Kubernetes, name: "Kubernetes" }, { icon: Workflow, name: "Jenkins" },
      { icon: Gitlab, name: "GitLab CI" }, { icon: Vercel, name: "Vercel" },
    ],
  },
];

export default function Skills() {
  return (
    <section id="skills" className="mx-auto max-w-7xl px-6 py-20 sm:px-10">
      <div className="text-center">
        <Kicker>Tech Stack</Kicker>
        <SectionTitle className="mt-2">Tools I build with</SectionTitle>
      </div>

      <div className="mt-14 grid gap-px overflow-hidden rounded-3xl border border-black/5 bg-black/5 sm:grid-cols-2">
        {groups.map((g) => (
          <div key={g.title} className="bg-white p-8">
            <div className="flex items-baseline justify-between">
              <h3 className="text-xl text-ink">{g.title}</h3>
              <span className="font-serif text-sm italic text-ink/50">{g.note}</span>
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              {g.items.map(({ icon: Icon, name }) => (
                <span
                  key={name}
                  className="inline-flex items-center gap-2 rounded-full bg-neutral-100 px-3 py-1.5 text-sm text-ink/80 transition hover:bg-lime hover:text-ink"
                >
                  <Icon className="size-4" />
                  {name}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
