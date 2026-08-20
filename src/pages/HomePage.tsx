import { useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { Trans, useTranslation } from "react-i18next";
import { DonateCta } from "../components/DonateCta";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import { LegalLinks } from "../components/LegalLinks";
import { useAuth } from "../hooks/useAuth";
import { BRAND } from "../i18n/brand";

export function HomePage() {
  const { t } = useTranslation();
  const { user, loading, signIn, signUp } = useAuth();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [searchParams] = useSearchParams();
  const nextPath = searchParams.get("next");
  const afterAuth =
    nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/library";

  if (!loading && user) return <Navigate to={afterAuth} replace />;

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      if (mode === "in") {
        await signIn(email.trim(), password);
      } else {
        const result = await signUp(email.trim(), password);
        if (result.needsConfirm) {
          setNotice(t("auth.confirmEmail"));
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t("errors.authFailed"));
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
          <p className="mb-3 text-sm uppercase tracking-[0.18em] text-white/60">{BRAND}</p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">{t("auth.headline")}</h1>
          <p className="mt-4 max-w-md text-white/70">{t("auth.body")}</p>
          <ul className="mt-6 space-y-2 text-sm text-white/60">
            <li>{t("auth.bullet1")}</li>
            <li>{t("auth.bullet2")}</li>
            <li>{t("auth.bullet3")}</li>
          </ul>
        </section>

        <form className="glass rounded-[32px] p-6" onSubmit={onSubmit}>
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
          <label className="mb-4 block text-sm">
            {t("auth.password")}
            <input
              className="mt-1 w-full rounded-2xl border border-white/20 bg-white/10 px-3 py-2.5 outline-none"
              type="password"
              autoComplete={mode === "in" ? "current-password" : "new-password"}
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          {error ? <p className="mb-3 text-sm text-rose-200">{error}</p> : null}
          {notice ? <p className="mb-3 text-sm text-emerald-200">{notice}</p> : null}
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
                  privacy: <Link className="text-white/75 underline-offset-2 hover:underline" to="/privacy" />,
                }}
              />
            </p>
          ) : (
            <p className="mt-3 text-center text-xs text-white/45">
              <Link className="underline-offset-2 hover:text-white/75 hover:underline" to="/privacy">
                {t("nav.privacyPolicy")}
              </Link>
            </p>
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
