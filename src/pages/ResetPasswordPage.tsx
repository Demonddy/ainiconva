import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, KeyRound } from "lucide-react";
import { useTranslation } from "react-i18next";
import { PasswordInput } from "../components/PasswordInput";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import { useToast } from "../components/Toast";
import { useAuth } from "../hooks/useAuth";
import { supabase } from "../lib/supabase";
import { BRAND } from "../i18n/brand";

export function ResetPasswordPage() {
  const { t } = useTranslation();
  const { updatePassword } = useAuth();
  const navigate = useNavigate();
  const { showError, showSuccess } = useToast();
  const [ready, setReady] = useState(false);
  const [checking, setChecking] = useState(true);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setReady(Boolean(data.session));
      setChecking(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || session) {
        setReady(Boolean(session));
        setChecking(false);
      }
    });
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (password !== confirm) {
      showError(new Error(t("errors.passwordsMismatch")));
      return;
    }
    setBusy(true);
    try {
      await updatePassword(password);
      showSuccess(t("auth.resetDone"), 6000);
      navigate("/library", { replace: true });
    } catch (err) {
      showError(err, "errors.couldNotUpdatePassword");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="safe-top safe-bottom mx-auto flex min-h-dvh max-w-lg flex-col px-4 py-8">
      <div className="mb-6 flex items-center justify-between gap-3">
        <Link className="glass inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm" to="/">
          <ArrowLeft className="h-4 w-4" />
          {t("common.backHome")}
        </Link>
        <LanguageSwitcher compact />
      </div>

      <section className="glass rounded-[32px] p-6 sm:p-8">
        <p className="text-xs uppercase tracking-[0.16em] text-white/50">{BRAND}</p>
        <h1 className="mt-2 text-2xl font-semibold">{t("auth.resetTitle")}</h1>

        {checking ? (
          <p className="mt-4 text-sm text-white/60">{t("common.loading")}</p>
        ) : !ready ? (
          <div className="mt-4 space-y-3">
            <p className="text-sm leading-relaxed text-white/70">{t("auth.resetInvalid")}</p>
            <Link className="glass inline-flex rounded-full px-4 py-2 text-sm" to="/">
              {t("auth.requestReset")}
            </Link>
          </div>
        ) : (
          <form className="mt-5 space-y-4" onSubmit={onSubmit}>
            <p className="text-sm text-white/65">{t("auth.resetBody")}</p>
            <label className="block text-sm">
              {t("auth.newPassword")}
              <PasswordInput
                value={password}
                onChange={setPassword}
                autoComplete="new-password"
                minLength={8}
                required
              />
            </label>
            <label className="block text-sm">
              {t("auth.confirmPassword")}
              <PasswordInput
                value={confirm}
                onChange={setConfirm}
                autoComplete="new-password"
                minLength={8}
                required
              />
            </label>
            <button
              className="glass-strong w-full rounded-full py-3 text-sm font-medium disabled:opacity-60"
              disabled={busy}
              type="submit"
            >
              <KeyRound className="me-1 inline h-4 w-4" />
              {busy ? t("common.working") : t("auth.saveNewPassword")}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
