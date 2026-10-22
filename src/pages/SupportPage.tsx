import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { LegalDocument, LegalSection } from "../components/LegalDocument";
import { SUPPORT_EMAIL, PRIVACY_EMAIL, LEGAL_EMAIL } from "../lib/legalSites";

const SECTION_IDS = ["contact", "channels", "faq", "abuse", "status"] as const;

function list(t: TFunction<"support">, key: string): string[] {
  const value = t(key, { returnObjects: true });
  return Array.isArray(value) ? value.map(String) : [];
}

type FaqItem = { q: string; a: string };

function faqItems(t: TFunction<"support">): FaqItem[] {
  const value = t("faq.items", { returnObjects: true });
  if (!Array.isArray(value)) return [];
  return value.filter(
    (item): item is FaqItem =>
      typeof item === "object" && item !== null && "q" in item && "a" in item,
  );
}

export function SupportPage() {
  const { t } = useTranslation("support");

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
      <LegalSection id="contact" title={t("sections.contact")}>
        <p>{t("contact.p1")}</p>
        <p>
          <a className="text-sky-200/90 underline-offset-2 hover:underline" href={`mailto:${SUPPORT_EMAIL}`}>
            {SUPPORT_EMAIL}
          </a>
        </p>
        <p>{t("contact.p2")}</p>
      </LegalSection>

      <LegalSection id="channels" title={t("sections.channels")}>
        <ul>
          {list(t, "channels.items").map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="pt-2">
          <a className="text-sky-200/90 underline-offset-2 hover:underline" href={`mailto:${PRIVACY_EMAIL}`}>
            {PRIVACY_EMAIL}
          </a>
          {" · "}
          <a className="text-sky-200/90 underline-offset-2 hover:underline" href={`mailto:${LEGAL_EMAIL}`}>
            {LEGAL_EMAIL}
          </a>
        </p>
      </LegalSection>

      <LegalSection id="faq" title={t("sections.faq")}>
        {faqItems(t).map((item) => (
          <div key={item.q} className="space-y-1">
            <h3 className="font-medium text-white/85">{item.q}</h3>
            <p>{item.a}</p>
          </div>
        ))}
      </LegalSection>

      <LegalSection id="abuse" title={t("sections.abuse")}>
        <p>{t("abuse.p1")}</p>
      </LegalSection>

      <LegalSection id="status" title={t("sections.status")}>
        <p>{t("status.p1")}</p>
      </LegalSection>
    </LegalDocument>
  );
}
