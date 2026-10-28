import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { BrandLockup } from "../components/BrandMark";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import { LegalLinks } from "../components/LegalLinks";
import { useAuth } from "../hooks/useAuth";
import { mcpRemoteUrl } from "../lib/mcpRemote";

export function ConnectLandingPage() {
  const { t } = useTranslation();
  const { user, loading } = useAuth();
  const url = mcpRemoteUrl() || "https://ainiconva.com/mcp";
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="safe-top safe-bottom mx-auto flex min-h-dvh max-w-lg flex-col px-4 py-8">
      <div className="mb-6 flex items-center justify-between gap-3">
        <Link className="glass inline-flex rounded-full px-3 py-2 text-sm" to="/">
          {t("common.backHome")}
        </Link>
        <LanguageSwitcher compact />
      </div>
      <section className="glass rounded-[32px] p-6 sm:p-8">
        <BrandLockup size="sm" tagline={t("brand.tagline")} />
        <h1 className="mt-5 text-2xl font-semibold">{t("connectLanding.title")}</h1>
        <p className="mt-3 text-sm leading-relaxed text-white/70">{t("connectLanding.body")}</p>
        <ol className="mt-5 list-decimal space-y-2 ps-5 text-sm text-white/70">
          <li>{t("connectLanding.step1")}</li>
          <li>{t("connectLanding.step2")}</li>
          <li>{t("connectLanding.step3")}</li>
        </ol>
        <p className="mt-5 break-all rounded-2xl bg-black/30 px-3 py-2.5 font-mono text-sm text-emerald-100">{url}</p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <button
            className="glass-strong rounded-full px-4 py-2.5 text-sm font-medium"
            type="button"
            onClick={() => void copy()}
          >
            {copied ? t("settings.copied") : t("settings.copyUrl")}
          </button>
          {!loading && user ? (
            <Link className="glass inline-flex items-center justify-center rounded-full px-4 py-2.5 text-sm" to="/settings">
              {t("connectLanding.openSettings")}
            </Link>
          ) : (
            <Link
              className="glass inline-flex items-center justify-center rounded-full px-4 py-2.5 text-sm"
              to={`/?next=${encodeURIComponent("/settings")}`}
            >
              {t("auth.signIn")}
            </Link>
          )}
        </div>
        <p className="mt-5 text-xs leading-relaxed text-white/45">{t("connectLanding.hint")}</p>
      </section>
      <LegalLinks className="mt-6 justify-center" />
    </div>
  );
}
