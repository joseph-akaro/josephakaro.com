import { ArrowRight } from "lucide-react";
import Contact from "@/components/forms/Contact";
import { form } from "@/lib/site";
import { cn } from "@/lib/utils";

/** Small italic serif kicker above section titles, e.g. "/ Best Projects". */
export function Kicker({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={cn("font-serif italic text-lg text-ink/70", className)}>
      / {children}
    </p>
  );
}

export function SectionTitle({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <h2 className={cn("text-4xl sm:text-6xl font-normal tracking-tight text-ink", className)}>
      {children}
    </h2>
  );
}

/** Dark pill button that opens the contact form. */
export function GetInTouch({ label = "Get In Touch", className }: { label?: string; className?: string }) {
  return (
    <Contact
      {...form}
      trigger={
        <button
          type="button"
          className={cn(
            "inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white shadow-[0_6px_20px_-6px_rgb(0_0_0/0.5)] transition hover:-translate-y-0.5 hover:bg-black",
            className,
          )}
        >
          <ArrowRight className="size-4" />
          {label}
        </button>
      }
    />
  );
}
