import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { LegalDocument, LegalSection } from "../components/LegalDocument";

const SECTION_IDS = ["what", "how", "types", "third", "control", "changes", "contact"] as const;

function list(t: TFunction<"cookies">, key: string): string[] {
  const value = t(key, { returnObjects: true });
  return Array.isArray(value) ? value.map(String) : [];
}

export function CookiesPage() {
  const { t } = useTranslation("cookies");

  return (
    <LegalDocument
      kicker={t("kicker")}
      title={t("title")}
      intro={t("intro")}
      officialNotice={t("officialNotice")}
      contentsLabel={t("contents")}
      contentsAria={t("contentsAria")}
      sections={SECTION_IDS.map((id) => ({ id, label: t(`sections.${id}`) }))}
    >
      <LegalSection id="what" title={t("sections.what")}>
        <p>{t("what.p1")}</p>
      </LegalSection>

      <LegalSection id="how" title={t("sections.how")}>
        <p>{t("how.p1")}</p>
        <ul>
          {list(t, "how.items").map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </LegalSection>

      <LegalSection id="types" title={t("sections.types")}>
        <p>{t("types.intro")}</p>
        <h3>{t("types.strictTitle")}</h3>
        <p>{t("types.strict")}</p>
        <h3>{t("types.prefTitle")}</h3>
        <p>{t("types.pref")}</p>
        <h3>{t("types.funcTitle")}</h3>
        <p>{t("types.func")}</p>
        <h3>{t("types.analyticsTitle")}</h3>
        <p>{t("types.analytics")}</p>
      </LegalSection>

      <LegalSection id="third" title={t("sections.third")}>
        <p>{t("third.p1")}</p>
      </LegalSection>

      <LegalSection id="control" title={t("sections.control")}>
        <p>{t("control.p1")}</p>
        <ul>
          {list(t, "control.items").map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p>{t("control.p2")}</p>
        <p>{t("control.p3")}</p>
      </LegalSection>

      <LegalSection id="changes" title={t("sections.changes")}>
        <p>{t("changes.p1")}</p>
      </LegalSection>

      <LegalSection id="contact" title={t("sections.contact")}>
        <p>{t("contact.p1")}</p>
        <p>{t("contact.p2")}</p>
      </LegalSection>
    </LegalDocument>
  );
}
