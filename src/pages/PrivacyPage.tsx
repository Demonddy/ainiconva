import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import type { TFunction } from "i18next";
import { Trans, useTranslation } from "react-i18next";
import { useAuth } from "../hooks/useAuth";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import { LegalLinks } from "../components/LegalLinks";
import { BRAND } from "../i18n/brand";

const EFFECTIVE = "August 19, 2026";

const SECTION_IDS = [
  "who-we-are",
  "promise",
  "collect",
  "use",
  "encryption",
  "sharing",
  "storage",
  "retention",
  "transfers",
  "rights",
  "children",
  "security",
  "changes",
  "contact",
] as const;

function list(t: TFunction<"privacy">, key: string): string[] {
  const value = t(key, { returnObjects: true });
  return Array.isArray(value) ? value.map(String) : [];
}

export function PrivacyPage() {
  const { t } = useTranslation("privacy");
  const { user } = useAuth();
  const backTo = user ? "/library" : "/";

  return (
    <div className="mx-auto flex h-full max-w-3xl flex-col overflow-y-auto px-4 py-8">
      <header className="mb-6 flex items-center justify-between gap-3">
        <Link className="glass inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm" to={backTo}>
          <ArrowLeft className="h-4 w-4" />
          {user ? t("common.backLibrary", { ns: "translation" }) : t("common.backHome", { ns: "translation" })}
        </Link>
        <div className="flex items-center gap-2">
          <LanguageSwitcher compact />
          <span className="text-sm font-semibold tracking-tight">{BRAND}</span>
        </div>
      </header>

      <article className="glass space-y-8 rounded-[32px] p-6 sm:p-8">
        <header>
          <p className="text-xs uppercase tracking-[0.16em] text-white/50">{t("kicker")}</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="mt-3 text-sm text-white/60">{t("effective", { date: EFFECTIVE })}</p>
          <p className="mt-3 rounded-2xl bg-white/6 px-3 py-2 text-xs text-white/55">{t("officialNotice")}</p>
          <p className="mt-4 text-sm leading-relaxed text-white/75">{t("intro")}</p>
        </header>

        <nav aria-label={t("contentsAria")} className="rounded-2xl bg-white/6 px-4 py-3">
          <p className="mb-2 text-xs uppercase tracking-[0.14em] text-white/45">{t("contents")}</p>
          <ol className="grid gap-1 text-sm text-white/70 sm:grid-cols-2">
            {SECTION_IDS.map((id) => (
              <li key={id}>
                <a className="hover:text-white" href={`#${id}`}>
                  {t(`sections.${id}`)}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <Section id="who-we-are" title={t("sections.who-we-are")}>
          <p>{t("who.p1")}</p>
          <p>{t("who.p2")}</p>
        </Section>

        <Section id="promise" title={t("sections.promise")}>
          <p>{t("promise.intro")}</p>
          <ul>
            {list(t, "promise.items").map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </Section>

        <Section id="collect" title={t("sections.collect")}>
          <h3>{t("collect.account")}</h3>
          <p>{t("collect.accountP1")}</p>
          <p>{t("collect.accountP2")}</p>
          <h3>{t("collect.sessions")}</h3>
          <p>{t("collect.sessionsIntro")}</p>
          <ul>
            {list(t, "collect.sessionsItems").map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p>
            <Trans
              ns="privacy"
              i18nKey="collect.sessionsEncrypt"
              components={{ enc: <a href="#encryption" /> }}
            />
          </p>
          <h3>{t("collect.tokens")}</h3>
          <p>{t("collect.tokensP")}</p>
          <h3>{t("collect.continue")}</h3>
          <p>{t("collect.continueP")}</p>
          <h3>{t("collect.tech")}</h3>
          <ul>
            {list(t, "collect.techItems").map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <h3>{t("collect.donations")}</h3>
          <p>{t("collect.donationsP")}</p>
          <h3>{t("collect.notCollect")}</h3>
          <p>{t("collect.notCollectP")}</p>
        </Section>

        <Section id="use" title={t("sections.use")}>
          <p>{t("use.intro")}</p>
          <ul>
            {list(t, "use.items").map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p>{t("use.basis")}</p>
        </Section>

        <Section id="encryption" title={t("sections.encryption")}>
          <p>{t("encryption.p1")}</p>
          <p>{t("encryption.p2")}</p>
          <p>{t("encryption.p3")}</p>
        </Section>

        <Section id="sharing" title={t("sections.sharing")}>
          <h3>{t("sharing.youChoose")}</h3>
          <ul>
            <li>
              <strong>{t("sharing.shareLinksTitle")}</strong> {t("sharing.shareLinks")}
            </li>
            <li>
              <strong>{t("sharing.mcpTitle")}</strong> {t("sharing.mcp")}
            </li>
            <li>
              <strong>{t("sharing.continueTitle")}</strong> {t("sharing.continue")}
            </li>
            <li>
              <strong>{t("sharing.exportsTitle")}</strong> {t("sharing.exports")}
            </li>
          </ul>
          <h3>{t("sharing.processors")}</h3>
          <ul>
            <li>
              <strong>{t("sharing.supabaseTitle")}</strong> {t("sharing.supabase")}
            </li>
            <li>
              <strong>{t("sharing.cloudflareTitle")}</strong> {t("sharing.cloudflare")}
            </li>
          </ul>
          <p>{t("sharing.processorsP")}</p>
          <h3>{t("sharing.legal")}</h3>
          <p>{t("sharing.legalP")}</p>
          <p>{t("sharing.noSell")}</p>
        </Section>

        <Section id="storage" title={t("sections.storage")}>
          <p>{t("storage.intro")}</p>
          <ul>
            <li>
              <strong>{t("storage.sessionTitle")}</strong> {t("storage.session")}
            </li>
            <li>
              <strong>{t("storage.prefsTitle")}</strong> {t("storage.prefs")}
            </li>
          </ul>
          <p>{t("storage.outro")}</p>
        </Section>

        <Section id="retention" title={t("sections.retention")}>
          <ul>
            {list(t, "retention.items").map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </Section>

        <Section id="transfers" title={t("sections.transfers")}>
          <p>{t("transfers.p1")}</p>
        </Section>

        <Section id="rights" title={t("sections.rights")}>
          <p>{t("rights.intro")}</p>
          <ul>
            {list(t, "rights.items").map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p>{t("rights.p2")}</p>
          <p>{t("rights.p3")}</p>
        </Section>

        <Section id="children" title={t("sections.children")}>
          <p>{t("children.p1")}</p>
        </Section>

        <Section id="security" title={t("sections.security")}>
          <p>{t("security.p1")}</p>
        </Section>

        <Section id="changes" title={t("sections.changes")}>
          <p>{t("changes.p1")}</p>
        </Section>

        <Section id="contact" title={t("sections.contact")}>
          <p>{t("contact.p1")}</p>
          <p>
            <a className="text-sky-200/90 underline-offset-2 hover:underline" href="mailto:privacy@ainiconva.com">
              privacy@ainiconva.com
            </a>
            {" · "}
            <a
              className="text-sky-200/90 underline-offset-2 hover:underline"
              href="https://github.com/Demonddy/ainiconva"
              rel="noreferrer"
              target="_blank"
            >
              github.com/Demonddy/ainiconva
            </a>
          </p>
          <p>{t("contact.p3")}</p>
        </Section>
      </article>

      <LegalLinks className="mt-6 justify-center pb-6" />
    </div>
  );
}

function Section({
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
