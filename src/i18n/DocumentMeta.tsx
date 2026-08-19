import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { applyDocumentLang } from "./locales";

export function DocumentMeta() {
  const { t, i18n } = useTranslation();

  useEffect(() => {
    document.title = t("meta.title");
    applyDocumentLang(i18n.resolvedLanguage ?? i18n.language);
  }, [t, i18n.language, i18n.resolvedLanguage]);

  return null;
}
