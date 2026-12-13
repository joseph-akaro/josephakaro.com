"use client";

import { useEffect } from "react";

/*
 * Remembers where a visitor first came from (a campaign's ?utm_source=, the referring site, or "direct"),
 * for 30 days in this browser, so an inquiry can say which channel brought the lead. Nothing is sent
 * anywhere until the visitor submits the contact form.
 */
const KEY = "ak_lead_source";
const DAYS_30 = 30 * 86_400_000;

export function readLeadSource(): string {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as { source: string; at: number } | null;
    if (saved && Date.now() - saved.at < DAYS_30) return saved.source;
  } catch {}
  return "";
}

export function LeadSource() {
  useEffect(() => {
    try {
      const params = new URLSearchParams(location.search);
      const campaign = (params.get("utm_source") || params.get("ref") || "").trim().toLowerCase().slice(0, 60);
      let referrer = "";
      if (document.referrer) {
        const host = new URL(document.referrer).hostname.toLowerCase();
        if (host && host !== location.hostname) referrer = host.replace(/^www\./, "");
      }
      const found = campaign || referrer;
      // A campaign link or another site always wins; "direct" only fills an empty slot.
      if (found) localStorage.setItem(KEY, JSON.stringify({ source: found, at: Date.now() }));
      else if (!readLeadSource()) localStorage.setItem(KEY, JSON.stringify({ source: "direct", at: Date.now() }));
    } catch {}
  }, []);
  return null;
}
