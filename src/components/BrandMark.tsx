import { useId } from "react";
import { BRAND } from "../i18n/brand";

/** Two chat turns merging into the encrypted library — the Ainiconva mark. */
export function BrandMark({
  className = "h-9 w-9",
  title = BRAND,
}: {
  className?: string;
  title?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const tile = `${uid}-tile`;
  const user = `${uid}-user`;
  const ai = `${uid}-ai`;
  const keep = `${uid}-keep`;

  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label={title}>
      <defs>
        <linearGradient id={tile} x1="8" y1="0" x2="60" y2="64" gradientUnits="userSpaceOnUse">
          <stop stopColor="#243056" />
          <stop offset="1" stopColor="#0b1020" />
        </linearGradient>
        <linearGradient id={user} x1="10" y1="12" x2="40" y2="28" gradientUnits="userSpaceOnUse">
          <stop stopColor="#c5ddff" />
          <stop offset="1" stopColor="#3b6cff" />
        </linearGradient>
        <linearGradient id={ai} x1="24" y1="26" x2="56" y2="42" gradientUnits="userSpaceOnUse">
          <stop stopColor="#edd5ff" />
          <stop offset="1" stopColor="#a855f7" />
        </linearGradient>
        <linearGradient id={keep} x1="26" y1="44" x2="40" y2="58" gradientUnits="userSpaceOnUse">
          <stop stopColor="#99f6e4" />
          <stop offset="1" stopColor="#2dd4bf" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${tile})`} />
      <rect x="1.25" y="1.25" width="61.5" height="61.5" rx="14.75" fill="none" stroke="#ffffff" strokeOpacity=".16" />
      <rect x="10" y="13" width="28" height="12" rx="6" fill={`url(#${user})`} />
      <rect x="26" y="28" width="28" height="12" rx="6" fill={`url(#${ai})`} />
      <path
        d="M24 25v6c0 4 3.5 8 8 8h0c4.5 0 8-4 8-8v-3"
        fill="none"
        stroke={`url(#${keep})`}
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle cx="32" cy="49.5" r="5.25" fill={`url(#${keep})`} />
    </svg>
  );
}

export function BrandLockup({
  tagline,
  size = "md",
  kicker,
}: {
  tagline?: string;
  kicker?: string;
  size?: "sm" | "md" | "lg";
}) {
  const markClass =
    size === "lg" ? "h-12 w-12" : size === "sm" ? "h-8 w-8" : "h-9 w-9";
  const nameClass =
    size === "lg" ? "text-base font-semibold tracking-tight" : "text-sm font-semibold tracking-tight";

  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <BrandMark className={markClass} />
      <span className="min-w-0 text-start">
        <span className={`block truncate ${nameClass}`}>{kicker ?? BRAND}</span>
        {tagline ? <span className="hidden truncate text-xs text-white/60 sm:block">{tagline}</span> : null}
      </span>
    </span>
  );
}
