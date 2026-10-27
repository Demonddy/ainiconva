import { useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { Trans, useTranslation } from "react-i18next";
import { DonateCta } from "../components/DonateCta";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import { LegalLinks } from "../components/LegalLinks";
import { PasswordInput } from "../components/PasswordInput";
import { PasswordRequirements } from "../components/PasswordRequirements";
import { useToast } from "../components/Toast";
import { useAuth } from "../hooks/useAuth";
import { BrandLockup } from "../components/BrandMark";
import { isStrongPassword, PASSWORD_MIN_LENGTH } from "../lib/passwordPolicy";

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
  const nextPath = searchParams.get("next");
  const afterAuth =
    nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/library";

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
          <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">{t("auth.headline")}</h1>
          <p className="mt-4 max-w-md text-white/70">{t("auth.body")}</p>
          <ul className="mt-6 space-y-2 text-sm text-white/60">
            <li>{t("auth.bullet1")}</li>
            <li>{t("auth.bullet2")}</li>
            <li>{t("auth.bullet3")}</li>
          </ul>
        </section>

        <form className="glass rounded-[32px] p-6" onSubmit={onSubmit}>
          {mode === "reset" ? (
            <>
              <h2 className="text-lg font-medium">{t("auth.forgotTitle")}</h2>
              <p className="mt-2 text-sm leading-relaxed text-white/65">{t("auth.forgotBody")}</p>
              <label className="mb-4 mt-4 block text-sm">
                {t("auth.email")}
                <input
                  className="mt-1 w-full rounded-2xl border border-white/20 bg-white/10 px-3 py-2.5 outline-none"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </label>
              <button
                className="glass-strong w-full rounded-full py-3 text-sm font-medium disabled:opacity-60"
                disabled={busy || loading}
                type="submit"
              >
                {busy ? t("common.working") : t("auth.sendResetLink")}
              </button>
              <button
                type="button"
                className="mt-3 w-full text-center text-sm text-white/55 hover:text-white/80"
                onClick={() => setMode("in")}
              >
                {t("auth.backToSignIn")}
              </button>
            </>
          ) : (
            <>
              <div className="mb-5 flex rounded-full bg-white/10 p-1 text-sm">
                <button
                  type="button"
                  className={`flex-1 rounded-full py-2 ${mode === "in" ? "bg-white/18" : "text-white/60"}`}
                  onClick={() => setMode("in")}
                >
                  {t("auth.signIn")}
                </button>
                <button
                  type="button"
                  className={`flex-1 rounded-full py-2 ${mode === "up" ? "bg-white/18" : "text-white/60"}`}
                  onClick={() => setMode("up")}
                >
                  {t("auth.createAccount")}
                </button>
              </div>
              <label className="mb-3 block text-sm">
                {t("auth.email")}
                <input
                  className="mt-1 w-full rounded-2xl border border-white/20 bg-white/10 px-3 py-2.5 outline-none"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </label>
              <label className="mb-1 block text-sm">
                {t("auth.password")}
                <PasswordInput
                  value={password}
                  onChange={setPassword}
                  autoComplete={mode === "in" ? "current-password" : "new-password"}
                  minLength={mode === "up" ? PASSWORD_MIN_LENGTH : undefined}
                  required
                />
              </label>
              {mode === "up" ? (
                <div className="mb-4">
                  <PasswordRequirements password={password} email={email} />
                </div>
              ) : (
                <div className="mb-4 text-end">
                  <button
                    type="button"
                    className="text-xs text-white/55 underline-offset-2 hover:text-white/80 hover:underline"
                    onClick={() => setMode("reset")}
                  >
                    {t("auth.forgotPassword")}
                  </button>
                </div>
              )}
              <button
                className="glass-strong w-full rounded-full py-3 text-sm font-medium disabled:opacity-60"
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
                  <p className="mt-3 text-center text-sm">
                    <Link className="text-white/70 underline-offset-2 hover:text-white hover:underline" to="/auth/magic">
                      {t("auth.useMagicLink")}
                    </Link>
                  </p>
                  <p className="mt-3 text-center text-xs text-white/45">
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
