import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { LegalLinks } from "./LegalLinks";
import { useAuth } from "../hooks/useAuth";
import { BRAND } from "../i18n/brand";

const EFFECTIVE = "October 21, 2026";

export function LegalDocument({
  kicker,
  title,
  intro,
  officialNotice,
  contentsAria,
  contentsLabel,
  sections,
  children,
}: {
  kicker: string;
  title: string;
  intro: string;
  officialNotice?: string;
  contentsAria?: string;
  contentsLabel?: string;
  sections?: { id: string; label: string }[];
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const backTo = user ? "/library" : "/";

  return (
    <div className="mx-auto flex h-full max-w-3xl flex-col overflow-y-auto px-4 py-8">
      <header className="mb-6 flex items-center justify-between gap-3">
        <Link className="glass inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm" to={backTo}>
          <ArrowLeft className="h-4 w-4" />
          {user ? t("common.backLibrary") : t("common.backHome")}
        </Link>
        <div className="flex items-center gap-2">
          <LanguageSwitcher compact />
          <span className="text-sm font-semibold tracking-tight">{BRAND}</span>
        </div>
      </header>

      <article className="glass space-y-8 rounded-[32px] p-6 sm:p-8">
        <header>
          <p className="text-xs uppercase tracking-[0.16em] text-white/50">{kicker}</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-3 text-sm text-white/60">
            {t("legal.effective", { date: EFFECTIVE, defaultValue: `Effective ${EFFECTIVE} · Last updated ${EFFECTIVE}` })}
          </p>
          {officialNotice ? (
            <p className="mt-3 rounded-2xl bg-white/6 px-3 py-2 text-xs text-white/55">{officialNotice}</p>
          ) : null}
          <p className="mt-4 text-sm leading-relaxed text-white/75">{intro}</p>
        </header>

        {sections && sections.length > 0 ? (
          <nav aria-label={contentsAria ?? contentsLabel} className="rounded-2xl bg-white/6 px-4 py-3">
            <p className="mb-2 text-xs uppercase tracking-[0.14em] text-white/45">{contentsLabel}</p>
            <ol className="grid gap-1 text-sm text-white/70 sm:grid-cols-2">
              {sections.map((s) => (
                <li key={s.id}>
                  <a className="hover:text-white" href={`#${s.id}`}>
                    {s.label}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        ) : null}

        {children}
      </article>

      <LegalLinks className="mt-6 justify-center pb-6" />
    </div>
  );
}

export function LegalSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-6 space-y-3">
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      <div className="privacy-prose space-y-3 text-sm leading-relaxed text-white/72">{children}</div>
    </section>
  );
}
