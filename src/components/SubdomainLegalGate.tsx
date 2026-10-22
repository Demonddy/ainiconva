import type { ReactNode } from "react";
import { pathForLegalHost } from "../lib/legalSites";
import { TermsPage } from "../pages/TermsPage";
import { PrivacyPage } from "../pages/PrivacyPage";
import { CookiesPage } from "../pages/CookiesPage";
import { SupportPage } from "../pages/SupportPage";

/** When a legal subdomain is opened, show that document regardless of path. */
export function SubdomainLegalGate({ children }: { children: ReactNode }) {
  if (typeof window === "undefined") return children;
  const path = pathForLegalHost(window.location.hostname);
  if (path === "/terms") return <TermsPage />;
  if (path === "/privacy") return <PrivacyPage />;
  if (path === "/cookies") return <CookiesPage />;
  if (path === "/support") return <SupportPage />;
  return children;
}
