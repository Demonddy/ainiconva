import { Link } from "react-router-dom";
import { HeartHandshake } from "lucide-react";
import { useTranslation } from "react-i18next";

export function DonateCta() {
  const { t } = useTranslation();
  return (
    <section className="glass rounded-[32px] p-5 sm:p-6">
      <p className="text-xs uppercase tracking-[0.16em] text-white/50">{t("donate.support")}</p>
      <h2 className="mt-2 text-xl font-semibold tracking-tight sm:text-2xl">{t("donate.ctaTitle")}</h2>
      <p className="mt-3 text-sm text-white/65">{t("donate.ctaBody")}</p>
      <Link
        className="glass-strong mt-4 inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-medium"
        to="/donate"
      >
        <HeartHandshake className="h-4 w-4" />
        {t("donate.ctaButton")}
      </Link>
    </section>
  );
}
