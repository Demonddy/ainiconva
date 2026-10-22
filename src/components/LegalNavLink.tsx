import { Link } from "react-router-dom";
import { legalHref } from "../lib/legalSites";

type LegalPath = "/terms" | "/privacy" | "/cookies" | "/support";

export function LegalNavLink({
  path,
  className,
  children,
}: {
  path: LegalPath;
  className?: string;
  children: React.ReactNode;
}) {
  const href = legalHref(path);
  if (href.startsWith("http")) {
    return (
      <a className={className} href={href}>
        {children}
      </a>
    );
  }
  return (
    <Link className={className} to={path}>
      {children}
    </Link>
  );
}
