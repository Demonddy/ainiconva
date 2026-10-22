import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { LegalDocument, LegalSection } from "../components/LegalDocument";

const SECTION_IDS = [
  "agreement",
  "service",
  "accounts",
  "acceptable",
  "content",
  "mcp",
  "ip",
  "donations",
  "disclaimer",
  "liability",
  "indemnity",
  "termination",
  "changes",
  "law",
  "contact",
] as const;

function list(t: TFunction<"terms">, key: string): string[] {
  const value = t(key, { returnObjects: true });
  return Array.isArray(value) ? value.map(String) : [];
}

export function TermsPage() {
  const { t } = useTranslation("terms");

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
      <LegalSection id="agreement" title={t("sections.agreement")}>
        <p>{t("agreement.p1")}</p>
        <p>{t("agreement.p2")}</p>
      </LegalSection>

      <LegalSection id="service" title={t("sections.service")}>
        <p>{t("service.p1")}</p>
        <p>{t("service.p2")}</p>
        <p>{t("service.p3")}</p>
      </LegalSection>

      <LegalSection id="accounts" title={t("sections.accounts")}>
        <p>{t("accounts.p1")}</p>
        <p>{t("accounts.p2")}</p>
        <p>{t("accounts.p3")}</p>
      </LegalSection>

      <LegalSection id="acceptable" title={t("sections.acceptable")}>
        <p>{t("acceptable.intro")}</p>
        <ul>
          {list(t, "acceptable.items").map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p>{t("acceptable.p2")}</p>
      </LegalSection>

      <LegalSection id="content" title={t("sections.content")}>
        <p>{t("content.p1")}</p>
        <p>{t("content.p2")}</p>
        <p>{t("content.p3")}</p>
        <p>{t("content.p4")}</p>
      </LegalSection>

      <LegalSection id="mcp" title={t("sections.mcp")}>
        <p>{t("mcp.p1")}</p>
        <p>{t("mcp.p2")}</p>
        <p>{t("mcp.p3")}</p>
      </LegalSection>

      <LegalSection id="ip" title={t("sections.ip")}>
        <p>{t("ip.p1")}</p>
        <p>{t("ip.p2")}</p>
      </LegalSection>

      <LegalSection id="donations" title={t("sections.donations")}>
        <p>{t("donations.p1")}</p>
      </LegalSection>

      <LegalSection id="disclaimer" title={t("sections.disclaimer")}>
        <p>{t("disclaimer.p1")}</p>
        <p>{t("disclaimer.p2")}</p>
        <p>{t("disclaimer.p3")}</p>
      </LegalSection>

      <LegalSection id="liability" title={t("sections.liability")}>
        <p>{t("liability.p1")}</p>
        <p>{t("liability.p2")}</p>
        <p>{t("liability.p3")}</p>
      </LegalSection>

      <LegalSection id="indemnity" title={t("sections.indemnity")}>
        <p>{t("indemnity.p1")}</p>
      </LegalSection>

      <LegalSection id="termination" title={t("sections.termination")}>
        <p>{t("termination.p1")}</p>
        <p>{t("termination.p2")}</p>
        <p>{t("termination.p3")}</p>
      </LegalSection>

      <LegalSection id="changes" title={t("sections.changes")}>
        <p>{t("changes.p1")}</p>
      </LegalSection>

      <LegalSection id="law" title={t("sections.law")}>
        <p>{t("law.p1")}</p>
        <p>{t("law.p2")}</p>
        <p>{t("law.p3")}</p>
      </LegalSection>

      <LegalSection id="contact" title={t("sections.contact")}>
        <p>{t("contact.p1")}</p>
        <p>{t("contact.p2")}</p>
        <p>{t("contact.p3")}</p>
      </LegalSection>
    </LegalDocument>
  );
}
