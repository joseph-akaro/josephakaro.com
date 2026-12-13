import "./globals.css";
import { Urbanist, Instrument_Serif } from "next/font/google";
import type { Metadata } from "next";
import { cn } from "@/lib/utils";
import { siteUrl } from "@/lib/notify";
import { LeadSource } from "@/components/LeadSource";

const urbanist = Urbanist({ subsets: ["latin"], variable: "--font-sans" });
const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-serif",
});

const description = "Full Stack Developer with specialization in backend and system architecture";

export const metadata: Metadata = {
  // Makes the link-preview image URLs absolute, which LinkedIn, X and WhatsApp require.
  metadataBase: new URL(siteUrl()),
  title: "Joseph Akaro",
  description,
  openGraph: { siteName: "Joseph Akaro", title: "Joseph Akaro", description, type: "website" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={cn("font-sans", urbanist.variable, instrumentSerif.variable)}>
      <body className="antialiased">
        {children}
        <LeadSource />
      </body>
    </html>
  );
}
