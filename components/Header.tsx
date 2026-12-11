"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { navLinks } from "@/lib/site";
import { GetInTouch } from "./site/Shared";
import { SectionLink } from "./site/SectionLink";

export default function Header() {
    const [open, setOpen] = useState(false);

    return (
        <header className="absolute inset-x-0 top-0 z-30">
            <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 sm:px-10">
                <Link href="/" className="font-serif text-2xl italic text-ink">
                    Joseph Akaro
                </Link>

                <ul className="hidden items-center gap-1 rounded-full border border-black/5 bg-white/60 p-1 backdrop-blur md:flex">
                    {navLinks.map((link) => (
                        <li key={link.title}>
                            <SectionLink
                                href={link.url}
                                className="block rounded-full px-4 py-1.5 text-sm text-ink/80 transition hover:bg-white hover:text-ink"
                            >
                                {link.title}
                            </SectionLink>
                        </li>
                    ))}
                </ul>

                <div className="hidden md:block">
                    <GetInTouch />
                </div>

                <button
                    type="button"
                    aria-label={open ? "Close menu" : "Open menu"}
                    aria-expanded={open}
                    onClick={() => setOpen((v) => !v)}
                    className="grid size-10 place-items-center rounded-full bg-white/70 text-ink shadow-sm backdrop-blur md:hidden"
                >
                    {open ? <X className="size-5" /> : <Menu className="size-5" />}
                </button>
            </nav>

            {open && (
                <div className="mx-4 rounded-3xl border border-black/5 bg-white/95 p-6 shadow-xl backdrop-blur md:hidden">
                    <ul className="flex flex-col gap-4 text-lg text-ink">
                        {navLinks.map((link) => (
                            <li key={link.title}>
                                <SectionLink href={link.url} onClick={() => setOpen(false)}>
                                    {link.title}
                                </SectionLink>
                            </li>
                        ))}
                    </ul>
                    <div className="mt-6">
                        <GetInTouch />
                    </div>
                </div>
            )}
        </header>
    );
}
