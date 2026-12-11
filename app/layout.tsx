import "./globals.css";
import { Urbanist, Instrument_Serif } from "next/font/google";
import { cn } from "@/lib/utils";

const urbanist = Urbanist({ subsets: ["latin"], variable: "--font-sans" });
const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-serif",
});

export const metadata = {
  title: "Joseph Akaro",
  description: "Full Stack Developer with specilization in backend and system architecture",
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
      </body>
    </html>
  );
}
