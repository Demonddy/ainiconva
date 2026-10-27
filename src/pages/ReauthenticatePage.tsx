import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AuthEmailInput, AuthOtpInput, AuthScreen } from "../components/AuthScreen";
import { useToast } from "../components/Toast";
import { useAuth } from "../hooks/useAuth";
import { isSafeNextPath, verifyEmailOtp } from "../lib/authOtp";
import { supabase } from "../lib/supabase";

export function ReauthenticatePage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { showError, showSuccess } = useToast();
  const [searchParams] = useSearchParams();
  const next = isSafeNextPath(searchParams.get("next")) ?? "/profile";

  const [email, setEmail] = useState(user?.email ?? "");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSend(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      if (user) {
        const { error } = await supabase.auth.reauthenticate();
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signInWithOtp({
          email: email.trim(),
          options: { shouldCreateUser: false },
        });
        if (error) throw error;
      }
      setSent(true);
      showSuccess(t("auth.flows.reauth.sent"), 8000);
    } catch (err) {
      showError(err, "errors.couldNotSendCode");
    } finally {
      setBusy(false);
    }
  }

  async function onVerify(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await verifyEmailOtp({ type: "email", email, token: code });
      showSuccess(t("auth.flows.reauth.success"), 5000);
      navigate(next, { replace: true });
    } catch (err) {
      showError(err, "errors.authLinkInvalid");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthScreen title={t("auth.flows.reauth.title")} body={t("auth.flows.reauth.body")}>
      <form className="space-y-4" onSubmit={sent ? onVerify : onSend}>
        <AuthEmailInput value={email} onChange={setEmail} label={t("auth.email")} />
        {sent ? <AuthOtpInput value={code} onChange={setCode} label={t("auth.oneTimeCode")} /> : null}
        <button
          className="glass-strong w-full rounded-full py-3 text-sm font-medium disabled:opacity-60"
          disabled={busy || (sent && code.length < 6)}
          type="submit"
        >
          {busy
            ? t("common.working")
            : sent
              ? t("auth.flows.reauth.cta")
              : t("auth.flows.reauth.send")}
        </button>
      </form>
      <p className="mt-4 text-center text-xs text-white/45">
        <Link className="underline-offset-2 hover:text-white/75 hover:underline" to={user ? "/profile" : "/"}>
          {user ? t("nav.profile") : t("auth.backToSignIn")}
        </Link>
      </p>
    </AuthScreen>
  );
}
