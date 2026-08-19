import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

export function LegalLinks({ className = "" }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <nav className={`flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/45 ${className}`}>
      <Link className="underline-offset-2 hover:text-white/80 hover:underline" to="/privacy">
        {t("nav.privacyPolicy")}
      </Link>
      <a
        className="underline-offset-2 hover:text-white/80 hover:underline"
        href="https://github.com/Demonddy/ainiconva"
        rel="noreferrer"
        target="_blank"
      >
        {t("nav.source")}
      </a>
    </nav>
  );
}
