/** Canonical legal / support hostnames for ainiconva.com */

export const PRIMARY_HOST = "ainiconva.com";
export const WWW_HOST = "www.ainiconva.com";

export const LEGAL_HOSTS = {
  terms: "terms.ainiconva.com",
  privacy: "privacy.ainiconva.com",
  cookies: "cookies.ainiconva.com",
  support: "support.ainiconva.com",
  legal: "legal.ainiconva.com",
} as const;

export type LegalPageId = keyof typeof LEGAL_HOSTS | "privacy";

const HOST_TO_PATH: Record<string, string> = {
  [LEGAL_HOSTS.terms]: "/terms",
  [LEGAL_HOSTS.privacy]: "/privacy",
  [LEGAL_HOSTS.cookies]: "/cookies",
  [LEGAL_HOSTS.support]: "/support",
  [LEGAL_HOSTS.legal]: "/terms",
};

const PAGE_TO_HOST: Record<string, string> = {
  "/terms": LEGAL_HOSTS.terms,
  "/privacy": LEGAL_HOSTS.privacy,
  "/cookies": LEGAL_HOSTS.cookies,
  "/support": LEGAL_HOSTS.support,
};

export function normalizeHost(host: string): string {
  return host.toLowerCase().split(":")[0] ?? "";
}

/** Path to serve when a legal subdomain is opened at `/`. */
export function pathForLegalHost(host: string): string | null {
  return HOST_TO_PATH[normalizeHost(host)] ?? null;
}

export function isAiniconvaProductionHost(host: string): boolean {
  const h = normalizeHost(host);
  return h === PRIMARY_HOST || h === WWW_HOST || h.endsWith(`.${PRIMARY_HOST}`);
}

/**
 * Prefer branded subdomains when the user is already on ainiconva.com;
 * otherwise use same-origin paths (workers.dev, localhost).
 */
export function legalHref(path: "/terms" | "/privacy" | "/cookies" | "/support"): string {
  if (typeof window === "undefined") return path;
  const host = normalizeHost(window.location.hostname);
  if (!isAiniconvaProductionHost(host)) return path;
  const sub = PAGE_TO_HOST[path];
  return sub ? `https://${sub}/` : path;
}

export const SUPPORT_EMAIL = "support@ainiconva.com";
export const PRIVACY_EMAIL = "privacy@ainiconva.com";
export const LEGAL_EMAIL = "legal@ainiconva.com";
