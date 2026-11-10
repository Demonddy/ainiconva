import { useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { Trans, useTranslation } from "react-i18next";
import { Boxes, Check, Cloud, FileOutput, Lock, Mail, Plus, User, Zap } from "lucide-react";
import { DonateCta } from "../components/DonateCta";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import { LegalLinks } from "../components/LegalLinks";
import { PasswordInput } from "../components/PasswordInput";
import { PasswordRequirements } from "../components/PasswordRequirements";
import { useToast } from "../components/Toast";
import { useAuth } from "../hooks/useAuth";
import { BrandLockup } from "../components/BrandMark";
import { isSafeNextPath } from "../lib/authOtpParse";
import { isStrongPassword, PASSWORD_MIN_LENGTH } from "../lib/passwordPolicy";

const featureChips = [
  { icon: Cloud, key: "auth.chipEncrypted" },
  { icon: FileOutput, key: "auth.chipExport" },
  { icon: Boxes, key: "auth.chipMcp" },
  { icon: Zap, key: "auth.chipLocal" },
] as const;

function splitHeadline(text: string) {
  const match = text.match(/^([^,，]+)[,，]\s*(.+)$/);
  if (!match) return { lead: text, accent: "" };
  return { lead: `${match[1].trim()},`, accent: match[2].trim() };
}

function ShieldMark() {
  return (
    <svg viewBox="0 0 88 96" className="h-24 w-24 shrink-0 sm:h-28 sm:w-28" aria-hidden="true">
      <defs>
        <linearGradient id="shield-fill" x1="12" y1="4" x2="76" y2="92" gradientUnits="userSpaceOnUse">
          <stop stopColor="#67e8f9" />
          <stop offset="0.55" stopColor="#22d3ee" />
          <stop offset="1" stopColor="#34d399" />
        </linearGradient>
        <radialGradient id="shield-glow" cx="50%" cy="45%" r="55%">
          <stop stopColor="#22d3ee" stopOpacity="0.55" />
          <stop offset="1" stopColor="#22d3ee" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="44" cy="48" rx="40" ry="42" fill="url(#shield-glow)" />
      <path
        d="M44 8 74 20v26c0 22-13.5 34.5-30 42-16.5-7.5-30-20-30-42V20L44 8z"
        fill="url(#shield-fill)"
        fillOpacity="0.18"
        stroke="url(#shield-fill)"
        strokeWidth="2.4"
      />
      <rect x="34" y="40" width="20" height="16" rx="3.5" fill="none" stroke="#d1fae5" strokeWidth="2.2" />
      <path d="M38 40v-4a6 6 0 0 1 12 0v4" fill="none" stroke="#d1fae5" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="44" cy="48" r="1.6" fill="#d1fae5" />
    </svg>
  );
}

type AuthMode = "in" | "up" | "reset";

export function HomePage() {
  const { t } = useTranslation();
  const { user, loading, signIn, signUp, requestPasswordReset } = useAuth();
  const [mode, setMode] = useState<AuthMode>("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const { showError, showSuccess } = useToast();

  const [searchParams] = useSearchParams();
  const afterAuth = isSafeNextPath(searchParams.get("next")) ?? "/library";

  if (!loading && user) return <Navigate to={afterAuth} replace />;

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (mode === "up" && !isStrongPassword(password, email.trim())) {
      showError(new Error(t("errors.weakPassword")));
      return;
    }
    setBusy(true);
    try {
      if (mode === "reset") {
        await requestPasswordReset(email.trim());
        showSuccess(t("auth.resetSent"), 8000);
        setMode("in");
        return;
      }
      if (mode === "in") {
        await signIn(email.trim(), password);
      } else {
        const result = await signUp(email.trim(), password);
        if (result.needsConfirm) {
          showSuccess(t("auth.confirmEmail"), 7000);
        }
      }
    } catch (err) {
      showError(err, mode === "reset" ? "errors.couldNotResetPassword" : "errors.authFailed");
    } finally {
      setBusy(false);
    }
  }

  const headline = splitHeadline(t("auth.headline"));

  return (
    <div className="safe-top safe-bottom mx-auto min-h-full max-w-5xl overflow-y-auto px-4 py-6 sm:py-10">
      <div className="mb-6 flex justify-end">
        <LanguageSwitcher compact />
      </div>
      <div className="grid items-start gap-8 md:grid-cols-2 md:items-center">
        <section className="pt-1">
          <div className="mb-5">
            <BrandLockup size="lg" tagline={t("brand.tagline")} />
          </div>
          <div className="flex items-start justify-between gap-3">
            <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
              <span className="block">{headline.lead}</span>
              {headline.accent ? <span className="text-mint-gradient mt-1 block">{headline.accent}</span> : null}
            </h1>
            <ShieldMark />
          </div>
          <p className="mt-4 flex max-w-md gap-2 text-sm leading-relaxed text-white/70">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
            <span>{t("auth.body")}</span>
          </p>
          <ul className="mt-6 flex flex-wrap gap-2">
            {featureChips.map((chip) => (
              <li
                key={chip.key}
                className="flex items-center gap-2 rounded-2xl border border-white/10 bg-black/30 px-3 py-2 text-xs text-white/80"
              >
                <chip.icon className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                {t(chip.key)}
              </li>
            ))}
          </ul>
        </section>

        <form className="glow-card glow-emerald rounded-[32px] p-5 sm:p-6" onSubmit={onSubmit}>
          {mode === "reset" ? (
            <>
              <h2 className="text-lg font-medium">{t("auth.forgotTitle")}</h2>
              <p className="mt-2 text-sm leading-relaxed text-white/65">{t("auth.forgotBody")}</p>
              <label className="mb-4 mt-4 block text-sm">
                <span className="sr-only">{t("auth.email")}</span>
                <span className="relative block">
                  <Mail className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/45" />
                  <input
                    className="field-glow py-3 ps-11 pe-4"
                    type="email"
                    autoComplete="email"
                    placeholder={t("auth.email")}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </span>
              </label>
              <button
                className="btn-gradient w-full rounded-full py-3.5 text-sm disabled:opacity-60"
                disabled={busy || loading}
                type="submit"
              >
                {busy ? t("common.working") : t("auth.sendResetLink")}
              </button>
              <button
                type="button"
                className="mt-3 w-full text-center text-sm text-emerald-300 hover:text-emerald-200"
                onClick={() => setMode("in")}
              >
                {t("auth.backToSignIn")}
              </button>
            </>
          ) : (
            <>
              <div className="mb-5 flex rounded-full bg-black/35 p-1 text-sm">
                <button
                  type="button"
                  className={`flex flex-1 items-center justify-center gap-2 rounded-full py-2.5 ${
                    mode === "in" ? "btn-mint" : "text-white/60"
                  }`}
                  onClick={() => setMode("in")}
                >
                  <User className="h-4 w-4" />
                  {t("auth.signIn")}
                </button>
                <button
                  type="button"
                  className={`flex flex-1 items-center justify-center gap-2 rounded-full py-2.5 ${
                    mode === "up" ? "btn-mint" : "text-white/60"
                  }`}
                  onClick={() => setMode("up")}
                >
                  <Plus className="h-4 w-4" />
                  {t("auth.createAccount")}
                </button>
              </div>
              <label className="mb-3 block">
                <span className="sr-only">{t("auth.email")}</span>
                <span className="relative block">
                  <Mail className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/45" />
                  <input
                    className="field-glow py-3 ps-11 pe-4"
                    type="email"
                    autoComplete="email"
                    placeholder={t("auth.email")}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </span>
              </label>
              <label className="mb-1 block">
                <span className="sr-only">{t("auth.password")}</span>
                <span className="relative block">
                  <Lock className="pointer-events-none absolute start-4 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-white/45" />
                  <PasswordInput
                    className="field-glow py-3 ps-11 pe-11"
                    value={password}
                    onChange={setPassword}
                    autoComplete={mode === "in" ? "current-password" : "new-password"}
                    minLength={mode === "up" ? PASSWORD_MIN_LENGTH : undefined}
                    placeholder={t("auth.password")}
                    required
                  />
                </span>
              </label>
              {mode === "up" ? (
                <div className="mb-4">
                  <PasswordRequirements password={password} email={email} />
                </div>
              ) : (
                <div className="mb-4 text-end">
                  <button
                    type="button"
                    className="text-sm font-medium text-emerald-300 hover:text-emerald-200"
                    onClick={() => setMode("reset")}
                  >
                    {t("auth.forgotPassword")}
                  </button>
                </div>
              )}
              <button
                className="btn-gradient flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm disabled:opacity-60"
                disabled={busy || loading}
                type="submit"
              >
                {busy ? t("common.working") : mode === "in" ? t("auth.enterLibrary") : t("auth.createAiniconva")}
              </button>
              {mode === "up" ? (
                <p className="mt-3 text-center text-xs leading-relaxed text-white/50">
                  <Trans
                    i18nKey="auth.signupLegal"
                    components={{
                      terms: <Link className="text-white/75 underline-offset-2 hover:underline" to="/terms" />,
                      privacy: <Link className="text-white/75 underline-offset-2 hover:underline" to="/privacy" />,
                      cookies: <Link className="text-white/75 underline-offset-2 hover:underline" to="/cookies" />,
                    }}
                  />
                </p>
              ) : (
                <>
                  <div className="mt-4 flex items-center gap-3 text-xs text-white/55">
                    <span className="h-px flex-1 bg-white/15" />
                    <Link className="min-w-0 text-center leading-snug hover:text-white" to="/auth/magic">
                      {t("auth.useMagicLink")}
                    </Link>
                    <span className="h-px flex-1 bg-white/15" />
                  </div>
                  <p className="mt-4 text-center text-xs text-white/45">
                    <Link className="underline-offset-2 hover:text-white/75 hover:underline" to="/terms">
                      {t("nav.termsOfService")}
                    </Link>
                    {" · "}
                    <Link className="underline-offset-2 hover:text-white/75 hover:underline" to="/privacy">
                      {t("nav.privacyPolicy")}
                    </Link>
                    {" · "}
                    <Link className="underline-offset-2 hover:text-white/75 hover:underline" to="/support">
                      {t("nav.support")}
                    </Link>
                  </p>
                </>
              )}
            </>
          )}
        </form>
      </div>
      <div className="mt-8">
        <DonateCta />
      </div>
      <LegalLinks className="mt-6 justify-center" />
    </div>
  );
}
