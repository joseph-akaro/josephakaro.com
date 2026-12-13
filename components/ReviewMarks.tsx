import { Star } from "lucide-react";
import type { ReviewSource } from "@/lib/reviews";
import { cn } from "@/lib/utils";

/** Google "G", for attributing reviews to Google. */
export function GoogleMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.9z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
    </svg>
  );
}

const STAR = "M12 2.5l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.7l7.1-.6z";

/** Trustpilot's green star, for attributing reviews to Trustpilot. */
export function TrustpilotMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path fill="#00b67a" d={STAR} />
    </svg>
  );
}

export function SourceMark({ source, className }: { source: ReviewSource; className?: string }) {
  if (source === "google") return <GoogleMark className={className} />;
  if (source === "trustpilot") return <TrustpilotMark className={className} />;
  return (
    <span className={cn("inline-grid place-items-center rounded-full bg-lime", className)} aria-hidden>
      <Star className="size-[60%] fill-ink text-ink" />
    </span>
  );
}

// Trustpilot colours its stars by score.
const tpColor = (v: number) => (v >= 4.5 ? "#00b67a" : v >= 3.5 ? "#73cf11" : v >= 2.5 ? "#ffce00" : v >= 1.5 ? "#ff8622" : "#ff3722");

function Row({ source, size, filled, color }: { source: ReviewSource; size: number; filled: boolean; color: string }) {
  return (
    <span className="flex gap-0.5">
      {[0, 1, 2, 3, 4].map((i) =>
        source === "trustpilot" ? (
          <span key={i} className="grid shrink-0 place-items-center rounded-[2px]" style={{ width: size, height: size, background: filled ? color : "#dcdce6" }}>
            <svg viewBox="0 0 24 24" style={{ width: size * 0.72, height: size * 0.72 }} aria-hidden>
              <path fill="white" d={STAR} />
            </svg>
          </span>
        ) : (
          <svg key={i} viewBox="0 0 24 24" className="shrink-0" style={{ width: size, height: size }} aria-hidden>
            <path fill={filled ? color : "#e5e5e5"} d={STAR} />
          </svg>
        ),
      )}
    </span>
  );
}

/** Five stars in the source's style; fractional values fill part of a star. */
export function Stars({ value, source, size = 16, className }: { value: number; source: ReviewSource; size?: number; className?: string }) {
  const color = source === "trustpilot" ? tpColor(value) : source === "google" ? "#fbbc04" : "#84cc16";
  const pct = Math.max(0, Math.min(100, (value / 5) * 100));
  return (
    <span className={cn("relative inline-flex", className)} role="img" aria-label={`Rated ${value} out of 5`}>
      <Row source={source} size={size} filled={false} color={color} />
      <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${pct}%` }}>
        <Row source={source} size={size} filled color={color} />
      </span>
    </span>
  );
}
