import { CodeXml, Globe, Layers, Users, Server, Database } from "lucide-react";
import { cn } from "@/lib/utils";

const left = [
  { label: "Full-Stack Dev", icon: CodeXml, color: "bg-orange-500", pos: "sm:ml-0 -rotate-3" },
  { label: "API Integrations", icon: Layers, color: "bg-sky-500", pos: "sm:ml-10 rotate-2" },
  { label: "WordPress", icon: Globe, color: "bg-ink", pos: "sm:ml-2 -rotate-2" },
];
const right = [
  { label: "System Architecture", icon: Server, color: "bg-amber-400", pos: "sm:mr-0 rotate-3" },
  { label: "Databases", icon: Database, color: "bg-pink-500", pos: "sm:mr-10 -rotate-2" },
  { label: "Open Source", icon: Users, color: "bg-lime-500", pos: "sm:mr-2 rotate-2" },
];

function Chip({ label, icon: Icon, color, pos }: (typeof left)[number]) {
  return (
    <span className={cn("inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs text-ink shadow-[0_8px_24px_-10px_rgb(0_0_0/0.35)]", pos)}>
      <span className={cn("grid size-6 place-items-center rounded-full text-white", color)}>
        <Icon className="size-3.5" />
      </span>
      {label}
    </span>
  );
}

/** "Hallo!" statement flanked by floating skill chips. */
export default function Focus() {
  return (
    <section id="about" className="mx-auto max-w-7xl px-6 py-20 sm:px-10">
      <p className="text-center font-serif text-2xl italic text-ink/70">Hallo!</p>
      <div className="mt-6 grid items-center gap-10 sm:grid-cols-[1fr_2.4fr_1fr]">
        <div className="order-2 flex flex-wrap justify-center gap-4 sm:order-1 sm:flex-col sm:items-start sm:gap-10">
          {left.map((c) => <Chip key={c.label} {...c} />)}
        </div>
        <p className="order-1 text-center text-3xl leading-tight tracking-tight text-ink sm:order-2 sm:text-5xl">
          I focus on building clean, scalable software and reliable APIs that{" "}
          <span className="text-ink/35">empower businesses and developers across East Africa</span>
        </p>
        <div className="order-3 flex flex-wrap justify-center gap-4 sm:flex-col sm:items-end sm:gap-10">
          {right.map((c) => <Chip key={c.label} {...c} />)}
        </div>
      </div>
    </section>
  );
}
