import { useTranslation } from "react-i18next";
import { LegalNavLink } from "./LegalNavLink";

const linkClass = "underline-offset-2 hover:text-white/80 hover:underline";

export function LegalLinks({ className = "" }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <nav className={`flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/45 ${className}`}>
      <LegalNavLink className={linkClass} path="/terms">
        {t("nav.termsOfService")}
      </LegalNavLink>
      <LegalNavLink className={linkClass} path="/privacy">
        {t("nav.privacyPolicy")}
      </LegalNavLink>
      <LegalNavLink className={linkClass} path="/cookies">
        {t("nav.cookiePolicy")}
      </LegalNavLink>
      <LegalNavLink className={linkClass} path="/support">
        {t("nav.support")}
      </LegalNavLink>
    </nav>
  );
}
