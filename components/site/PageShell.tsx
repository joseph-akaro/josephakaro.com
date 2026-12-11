import Header from "@/components/Header";
import Footer from "@/components/Footer";

/** Layout for inner public pages (projects, blog): header, soft lime glow, footer. */
export default function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative isolate bg-white text-ink">
      <div className="glow-top pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px]" />
      <Header />
      <div className="pt-28 sm:pt-32">{children}</div>
      <Footer />
    </main>
  );
}
