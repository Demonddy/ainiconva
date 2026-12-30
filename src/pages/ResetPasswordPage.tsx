import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { KeyRound } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AuthEmailInput, AuthOtpInput, AuthScreen } from "../components/AuthScreen";
import { FormSkeleton } from "../components/Skeleton";
import { PasswordInput } from "../components/PasswordInput";
import { PasswordRequirements } from "../components/PasswordRequirements";
import { isStrongPassword, PASSWORD_MIN_LENGTH } from "../lib/passwordPolicy";
import { useToast } from "../components/Toast";
import { useAuth } from "../hooks/useAuth";
import { readAuthSearchParams, verifyEmailOtp } from "../lib/authOtp";
import { supabase } from "../lib/supabase";

export function ResetPasswordPage() {
  const { t } = useTranslation();
  const { updatePassword } = useAuth();
  const navigate = useNavigate();
  const { showError, showSuccess } = useToast();
  const [searchParams] = useSearchParams();
  const parsed = readAuthSearchParams(searchParams.toString());

  const [ready, setReady] = useState(false);
  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState(parsed.email);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    let mounted = true;

    async function fromLink() {
      if (parsed.tokenHash) {
        if (started.current) return;
        started.current = true;
        try {
          await verifyEmailOtp({ type: "recovery", tokenHash: parsed.tokenHash });
          if (!mounted) return;
          setReady(true);
          setChecking(false);
          return;
        } catch (err) {
          if (!mounted) return;
          setChecking(false);
          showError(err, "errors.authLinkInvalid");
          return;
        }
      }
      const { data } = await supabase.auth.getSession();
      if (!mounted) return;
      setReady(Boolean(data.session));
      setChecking(false);
    }

    void fromLink();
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parsed.tokenHash]);

  async function onVerifyCode(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await verifyEmailOtp({ type: "recovery", email, token: code });
      setReady(true);
    } catch (err) {
      showError(err, "errors.authLinkInvalid");
    } finally {
      setBusy(false);
    }
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (password !== confirm) {
      showError(new Error(t("errors.passwordsMismatch")));
      return;
    }
    if (!isStrongPassword(password, email)) {
      showError(new Error(t("errors.weakPassword")));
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
    <AuthScreen
      title={t("auth.resetTitle")}
      body={checking ? t("auth.flows.verifying") : ready ? t("auth.resetBody") : t("auth.flows.recovery.body")}
    >
      {checking ? (
        <FormSkeleton />
      ) : !ready ? (
        <form className="space-y-4" onSubmit={onVerifyCode}>
          <AuthEmailInput value={email} onChange={setEmail} label={t("auth.email")} />
          <AuthOtpInput value={code} onChange={setCode} label={t("auth.oneTimeCode")} />
          <button
            className="glass-strong w-full rounded-full py-3 text-sm font-medium disabled:opacity-60"
            disabled={busy || code.length < 6}
            type="submit"
          >
            {busy ? t("common.working") : t("auth.flows.recovery.cta")}
          </button>
          <p className="text-center text-xs text-white/45">
            <Link className="underline-offset-2 hover:text-white/75 hover:underline" to="/">
              {t("auth.requestReset")}
            </Link>
          </p>
        </form>
      ) : (
        <form className="space-y-4" onSubmit={onSubmit}>
          <label className="block text-sm">
            {t("auth.newPassword")}
            <PasswordInput
              value={password}
              onChange={setPassword}
              autoComplete="new-password"
              minLength={PASSWORD_MIN_LENGTH}
              required
            />
          </label>
          <PasswordRequirements password={password} email={email} />
          <label className="block text-sm">
            {t("auth.confirmPassword")}
            <PasswordInput
              value={confirm}
              onChange={setConfirm}
              autoComplete="new-password"
              minLength={PASSWORD_MIN_LENGTH}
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
    </AuthScreen>
  );
}
