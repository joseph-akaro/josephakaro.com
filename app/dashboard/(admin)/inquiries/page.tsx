import Link from "next/link";
import { Archive, Briefcase, Check, Mail, Phone, RotateCcw } from "lucide-react";
import { requireAdmin } from "@/lib/admin";
import { serialize } from "@/lib/db";
import { deleteInquiry, setInquiryStatus } from "@/app/dashboard/actions";
import { Notice, PageHeader } from "@/components/admin/PageHeader";
import { DeleteButton } from "@/components/admin/ui";
import { cn } from "@/lib/utils";
import { sourceLabel } from "@/lib/finance";

type Inquiry = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  inquiry_type: string;
  description: string;
  budget: string | null;
  source: string | null;
  timeline: string | null;
  reference_link: string | null;
  status: "new" | "replied" | "archived";
  created_at: string;
};

const tabs = [
  { key: "open", label: "Open" },
  { key: "archived", label: "Archived" },
] as const;

function when(iso: string) {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
}

function StatusButton({ id, status, children, className }: { id: string; status: Inquiry["status"]; children: React.ReactNode; className?: string }) {
  return (
    <form action={setInquiryStatus}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <button type="submit" className={cn("inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm transition", className)}>
        {children}
      </button>
    </form>
  );
}

export default async function AdminInquiries({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { sql } = await requireAdmin();
  const params = await searchParams;
  const view = params.view === "archived" ? "archived" : "open";

  const inquiries = serialize<Inquiry>(
    view === "archived"
      ? await sql`select * from inquiries where status = 'archived' order by created_at desc limit 200`
      : await sql`select * from inquiries where status <> 'archived' order by (status = 'new') desc, created_at desc limit 200`,
  );

  return (
    <>
      <PageHeader title="Inquiries" subtitle="Messages sent through the Get In Touch form." />
      <Notice params={params} />

      <div className="mb-6 inline-flex rounded-full bg-white p-1 ring-1 ring-black/5">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={t.key === "open" ? "/dashboard/inquiries" : "/dashboard/inquiries?view=archived"}
            className={cn("rounded-full px-4 py-1.5 text-sm transition", view === t.key ? "bg-ink text-white" : "text-ink/60 hover:text-ink")}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {inquiries.length === 0 ? (
        <div className="rounded-3xl bg-white p-10 text-center ring-1 ring-black/5">
          <p className="font-serif text-2xl italic">{view === "archived" ? "Nothing archived" : "Inbox zero"}</p>
          <p className="mt-2 text-sm text-ink/55">New inquiries from your site will show up here.</p>
        </div>
      ) : (
        <ul className="space-y-4">
          {inquiries.map((q) => {
            const subject = encodeURIComponent(`Re: your ${q.inquiry_type.toLowerCase()} inquiry`);
            const body = encodeURIComponent(`Hi ${q.name.split(" ")[0]},\n\nThanks for reaching out about your project.\n\n`);
            return (
              <li key={q.id} className={cn("rounded-3xl bg-white p-6 shadow-sm ring-1", q.status === "new" ? "ring-lime-400" : "ring-black/5")}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-lg font-medium">{q.name}</p>
                      {q.status === "new" && <span className="rounded-full bg-lime px-2 py-0.5 text-xs font-medium">New</span>}
                      {q.status === "replied" && <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs text-ink/60">Replied</span>}
                    </div>
                    <p className="mt-0.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink/55">
                      <a href={`mailto:${q.email}`} className="inline-flex items-center gap-1.5 hover:text-ink"><Mail className="size-3.5" />{q.email}</a>
                      {q.phone && <a href={`tel:${q.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1.5 hover:text-ink"><Phone className="size-3.5" />{q.phone}</a>}
                    </p>
                  </div>
                  <p className="text-xs text-ink/45">{when(q.created_at)}</p>
                </div>

                <div className="mt-4 flex flex-wrap gap-2 text-xs">
                  {[q.inquiry_type, q.budget, q.timeline, q.source && `via ${sourceLabel(q.source)}`].filter(Boolean).map((t) => (
                    <span key={t} className="rounded-full bg-neutral-100 px-2.5 py-1 text-ink/70">{t}</span>
                  ))}
                </div>

                <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-ink/80">{q.description}</p>
                {q.reference_link && (
                  <a href={q.reference_link} target="_blank" rel="noopener noreferrer nofollow" className="mt-3 inline-block break-all text-sm text-ink/60 underline underline-offset-4 hover:text-ink">
                    {q.reference_link}
                  </a>
                )}

                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-black/5 pt-4">
                  <a href={`mailto:${q.email}?subject=${subject}&body=${body}`} className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-1.5 text-sm text-white transition hover:bg-black">
                    <Mail className="size-4" /> Reply by email
                  </a>
                  <Link href={`/dashboard/clients/new?inquiry=${q.id}`} className="inline-flex items-center gap-1.5 rounded-full bg-lime px-4 py-1.5 text-sm text-ink transition hover:bg-lime-400">
                    <Briefcase className="size-4" /> Onboard as client
                  </Link>
                  {q.status === "new" && (
                    <StatusButton id={q.id} status="replied" className="text-ink/70 hover:bg-neutral-100 hover:text-ink"><Check className="size-4" /> Mark replied</StatusButton>
                  )}
                  {q.status === "archived" ? (
                    <StatusButton id={q.id} status="replied" className="text-ink/70 hover:bg-neutral-100 hover:text-ink"><RotateCcw className="size-4" /> Restore</StatusButton>
                  ) : (
                    <StatusButton id={q.id} status="archived" className="text-ink/70 hover:bg-neutral-100 hover:text-ink"><Archive className="size-4" /> Archive</StatusButton>
                  )}
                  <div className="ml-auto"><DeleteButton action={deleteInquiry} id={q.id} label={`inquiry from ${q.name}`} /></div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
