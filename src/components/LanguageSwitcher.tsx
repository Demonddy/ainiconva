import { useTranslation } from "react-i18next";
import { changeAppLanguage } from "../i18n";
import { LOCALE_LABELS, LOCALES, normalizeLocale } from "../i18n/locales";
import { useAuth } from "../hooks/useAuth";
import { DarkSelect } from "./DarkSelect";

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { i18n, t } = useTranslation();
  const { user } = useAuth();
  const current = normalizeLocale(i18n.resolvedLanguage ?? i18n.language);

  return (
    <div className={compact ? "inline-flex min-w-0 items-center" : "block text-sm"}>
      {compact ? null : <span className="mb-1 block text-white/70">{t("language.label")}</span>}
      <DarkSelect
        compact={compact}
        ariaLabel={t("language.aria")}
        value={current}
        options={LOCALES.map((locale) => ({ value: locale, label: LOCALE_LABELS[locale] }))}
        onChange={(locale) => {
          void changeAppLanguage(locale, { persistProfile: Boolean(user) });
        }}
      />
    </div>
  );
}
