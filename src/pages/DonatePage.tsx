import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Check, Copy, HeartHandshake, PartyPopper, ShieldAlert, Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../hooks/useAuth";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import { LegalLinks } from "../components/LegalLinks";
import { BRAND } from "../i18n/brand";
import {
  DONATION_NETWORKS,
  getDonationNetwork,
  type DonationNetworkId,
} from "../lib/donations";

const stepKeys = ["donate.steps.read", "donate.steps.network", "donate.steps.send"] as const;

const burstDots = [
  { top: "8%", left: "12%", background: "#7dd3fc", delay: "0s" },
  { top: "14%", right: "16%", background: "#f9a8d4", delay: "0.2s" },
  { top: "22%", left: "78%", background: "#86efac", delay: "0.35s" },
  { top: "70%", left: "10%", background: "#fde68a", delay: "0.15s" },
  { top: "76%", right: "14%", background: "#c4b5fd", delay: "0.45s" },
  { top: "48%", left: "6%", background: "#67e8f9", delay: "0.55s" },
  { top: "52%", right: "8%", background: "#fda4af", delay: "0.1s" },
];

export function DonatePage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [networkId, setNetworkId] = useState<DonationNetworkId | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [thanksOpen, setThanksOpen] = useState(false);

  const network = getDonationNetwork(networkId);
  const backTo = user ? "/library" : "/";
  const backLabel = user ? t("common.backLibrary") : t("common.backHome");

  async function copyAddress() {
    if (!network) return;
    await navigator.clipboard.writeText(network.address);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  function exitStepThree() {
    setThanksOpen(true);
  }

  function finishThanks() {
    setThanksOpen(false);
    navigate(backTo);
  }

  return (
    <div className="mx-auto flex h-full max-w-3xl flex-col overflow-y-auto px-4 py-8">
      <header className="mb-6 flex items-center justify-between gap-3">
        {step === 2 ? (
          <button
            className="glass inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm"
            type="button"
            onClick={exitStepThree}
          >
            <ArrowLeft className="h-4 w-4" />
            {backLabel}
          </button>
        ) : (
          <Link className="glass inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm" to={backTo}>
            <ArrowLeft className="h-4 w-4" />
            {backLabel}
          </Link>
        )}
        <div className="flex items-center gap-2">
          <LanguageSwitcher compact />
          <span className="text-sm font-semibold tracking-tight">{BRAND}</span>
        </div>
      </header>

      <div className="mb-6 flex items-center gap-2">
        {stepKeys.map((key, index) => {
          const done = index < step;
          const active = index === step;
          return (
            <div key={key} className="flex min-w-0 flex-1 items-center gap-2">
              <div
                className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-semibold ${
                  done ? "bg-emerald-400/25 text-emerald-100" : active ? "glass-strong" : "bg-white/10 text-white/50"
                }`}
              >
                {done ? <Check className="h-4 w-4" /> : index + 1}
              </div>
              <span className={`hidden truncate text-xs sm:inline ${active ? "text-white" : "text-white/50"}`}>
                {t(key)}
              </span>
              {index < stepKeys.length - 1 ? <span className="h-px flex-1 bg-white/15" /> : null}
            </div>
          );
        })}
      </div>

      {step === 0 ? (
        <section className="glass space-y-4 rounded-[32px] p-6">
          <p className="text-xs uppercase tracking-[0.16em] text-white/50">{t("donate.stepOf", { current: 1, total: 3 })}</p>
          <h1 className="flex items-start gap-3 text-2xl font-semibold tracking-tight sm:text-3xl">
            <HeartHandshake className="mt-1 h-7 w-7 shrink-0 text-rose-200" />
            {t("donate.heroTitle")}
          </h1>
          <p className="rounded-2xl bg-amber-400/12 px-4 py-3 text-sm text-amber-50">{t("donate.heroWarn")}</p>
          <p className="text-sm text-white/70">{t("donate.heroBody")}</p>
          <button
            className="glass-strong rounded-full px-5 py-3 text-sm font-medium"
            type="button"
            onClick={() => setStep(1)}
          >
            {t("donate.continueNetwork")}
          </button>
        </section>
      ) : null}

      {step === 1 ? (
        <section className="glass space-y-4 rounded-[32px] p-6">
          <p className="text-xs uppercase tracking-[0.16em] text-white/50">{t("donate.stepOf", { current: 2, total: 3 })}</p>
          <h1 className="text-2xl font-semibold tracking-tight">{t("donate.selectTitle")}</h1>
          <p className="flex items-start gap-2 text-sm text-rose-100">
            <ShieldAlert className="mt-0.5 h-4 w-4" />
            {t("donate.wrongNetwork")}
          </p>
          <div className="grid gap-3">
            {DONATION_NETWORKS.map((item) => {
              const selected = networkId === item.id;
              return (
                <button
                  key={item.id}
                  className={`rounded-3xl border px-4 py-4 text-start transition ${
                    selected
                      ? "border-white/50 bg-white/16"
                      : "border-white/15 bg-white/6 hover:bg-white/10"
                  }`}
                  type="button"
                  onClick={() => {
                    setNetworkId(item.id);
                    setConfirmed(false);
                  }}
                >
                  <span className="block text-base font-medium">{t(`donate.networks.${item.id}.name`)}</span>
                  <span className="mt-1 block text-sm text-white/65">
                    {t("donate.accepts", { value: t(`donate.networks.${item.id}.accepts`) })}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="glass rounded-full px-4 py-2.5 text-sm" type="button" onClick={() => setStep(0)}>
              {t("common.back")}
            </button>
            <button
              className="glass-strong rounded-full px-5 py-2.5 text-sm font-medium disabled:opacity-50"
              disabled={!networkId}
              type="button"
              onClick={() => setStep(2)}
            >
              {t("donate.useAddress", { network: network?.shortName ?? t("common.select") })}
            </button>
          </div>
        </section>
      ) : null}

      {step === 2 && network ? (
        <section className="glass space-y-4 rounded-[32px] p-6">
          <p className="text-xs uppercase tracking-[0.16em] text-white/50">
            {t("donate.stepOf", { current: 3, total: 3 })} · {t(`donate.networks.${network.id}.name`)}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">{t("donate.sendOnly", { network: network.shortName })}</h1>
          <p className="text-sm text-white/70">
            {t("donate.accepts", { value: t(`donate.networks.${network.id}.accepts`) })}
          </p>
          <p className="rounded-2xl bg-rose-400/12 px-4 py-3 text-sm text-rose-50">
            {t(`donate.networks.${network.id}.warning`)}
          </p>

          <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-white/8 px-4 py-3 text-sm">
            <input
              className="mt-1"
              type="checkbox"
              checked={confirmed}
              onChange={(event) => setConfirmed(event.target.checked)}
            />
            <span>
              {t("donate.confirm", {
                accepts: t(`donate.networks.${network.id}.accepts`),
                network: network.shortName,
              })}
            </span>
          </label>

          {confirmed ? (
            <div className="space-y-4">
              <div className="mx-auto max-w-xs overflow-hidden rounded-3xl bg-black/30 p-2">
                <img alt={t(`donate.networks.${network.id}.qrAlt`)} className="block w-full rounded-2xl" src={network.qrSrc} />
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.14em] text-white/50">
                  {t("donate.addressLabel", { network: network.shortName })}
                </p>
                <p className="mt-2 break-all font-mono text-sm text-sky-100">{network.address}</p>
                <button
                  className="glass mt-3 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm"
                  type="button"
                  onClick={() => void copyAddress()}
                >
                  <Copy className="h-4 w-4" />
                  {copied ? t("donate.addressCopied") : t("donate.copyAddress")}
                </button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-white/55">{t("donate.revealHint")}</p>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              className="glass rounded-full px-4 py-2.5 text-sm"
              type="button"
              onClick={() => {
                setConfirmed(false);
                setStep(1);
              }}
            >
              {t("donate.chooseDifferent")}
            </button>
            <button
              className="glass-strong rounded-full px-5 py-2.5 text-sm font-medium"
              type="button"
              onClick={exitStepThree}
            >
              {t("common.done")}
            </button>
          </div>
        </section>
      ) : null}

      {thanksOpen ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/55 px-4 backdrop-blur-md">
          <div className="donate-thanks-burst pointer-events-none absolute inset-0 overflow-hidden">
            {burstDots.map((dot, index) => (
              <span
                key={index}
                style={{
                  top: dot.top,
                  left: dot.left,
                  right: dot.right,
                  background: dot.background,
                  animationDelay: dot.delay,
                  boxShadow: `0 0 18px ${dot.background}`,
                }}
              />
            ))}
          </div>
          <div className="donate-thanks-card glass-strong relative w-full max-w-md rounded-[32px] p-7 text-center">
            <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-emerald-300/20 text-emerald-100">
              <PartyPopper className="h-8 w-8" />
            </div>
            <p className="text-xs uppercase tracking-[0.2em] text-emerald-100/80">{t("donate.thanksKicker")}</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight">{t("donate.thanksTitle")}</h2>
            <p className="mt-3 text-sm leading-relaxed text-white/75">{t("donate.thanksBody")}</p>
            <p className="mt-3 inline-flex items-center gap-1 text-sm text-amber-100">
              <Sparkles className="h-4 w-4" />
              {t("donate.thanksSpark")}
            </p>
            <button
              className="glass-strong mt-6 w-full rounded-full px-5 py-3 text-sm font-medium"
              type="button"
              onClick={finishThanks}
            >
              {t("common.continue")}
            </button>
          </div>
        </div>
      ) : null}

      <LegalLinks className="mt-8 justify-center pb-4" />
    </div>
  );
}
