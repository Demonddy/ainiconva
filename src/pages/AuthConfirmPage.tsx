import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AuthEmailInput, AuthOtpInput, AuthScreen } from "../components/AuthScreen";
import { FormSkeleton } from "../components/Skeleton";
import { PasswordInput } from "../components/PasswordInput";
import { PasswordRequirements } from "../components/PasswordRequirements";
import { useAuth } from "../hooks/useAuth";
import { type AuthEmailFlow, readAuthSearchParams, verifyEmailOtp } from "../lib/authOtp";
import { isStrongPassword, PASSWORD_MIN_LENGTH } from "../lib/passwordPolicy";
import { useToast } from "../components/Toast";

const FLOW_OTP = {
  signup: "signup",
  invite: "invite",
  email_change: "email_change",
} as const;

export function AuthConfirmPage({ flow }: { flow: AuthEmailFlow }) {
  const { t } = useTranslation();
  const { user, updatePassword } = useAuth();
  const navigate = useNavigate();
  const { showError, showSuccess } = useToast();
  const [searchParams] = useSearchParams();
  const parsed = readAuthSearchParams(searchParams.toString());
  const otpType = FLOW_OTP[flow];

  const [status, setStatus] = useState<"idle" | "working" | "done" | "invite-password">(
    parsed.tokenHash ? "working" : "idle",
  );
  const [email, setEmail] = useState(parsed.email);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (!parsed.tokenHash || started.current) return;
    started.current = true;
    let mounted = true;
    verifyEmailOtp({ type: otpType, tokenHash: parsed.tokenHash })
      .then(() => {
        if (!mounted) return;
        if (flow === "invite") {
          setStatus("invite-password");
          return;
        }
        setStatus("done");
        showSuccess(t(`auth.flows.${flow}.success`), 6000);
        navigate(flow === "email_change" ? "/profile" : "/library", { replace: true });
      })
      .catch((err: unknown) => {
        if (!mounted) return;
        setStatus("idle");
        showError(err, "errors.authLinkInvalid");
      });
    return () => {
      mounted = false;
    };
    // Verify once from the inbound link.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parsed.tokenHash, otpType, flow]);

  async function onVerify(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await verifyEmailOtp({ type: otpType, email, token: code });
      if (flow === "invite") {
        setStatus("invite-password");
        return;
      }
      showSuccess(t(`auth.flows.${flow}.success`), 6000);
      navigate(flow === "email_change" ? "/profile" : "/library", { replace: true });
    } catch (err) {
      showError(err, "errors.authLinkInvalid");
    } finally {
      setBusy(false);
    }
  }

  async function onInvitePassword(event: React.FormEvent) {
    event.preventDefault();
    if (password !== confirm) {
      showError(new Error(t("errors.passwordsMismatch")));
      return;
    }
    if (!isStrongPassword(password, user?.email ?? email)) {
      showError(new Error(t("errors.weakPassword")));
      return;
    }
    setBusy(true);
    try {
      await updatePassword(password);
      showSuccess(t("auth.flows.invite.passwordSet"), 6000);
      navigate("/library", { replace: true });
    } catch (err) {
      showError(err, "errors.couldNotUpdatePassword");
    } finally {
      setBusy(false);
    }
  }

  if (status === "working") {
    return (
      <AuthScreen title={t(`auth.flows.${flow}.title`)} body={t("auth.flows.verifying")}>
        <FormSkeleton />
      </AuthScreen>
    );
  }

  if (status === "invite-password") {
    return (
      <AuthScreen title={t("auth.flows.invite.passwordTitle")} body={t("auth.flows.invite.passwordBody")}>
        <form className="space-y-4" onSubmit={onInvitePassword}>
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
          <PasswordRequirements password={password} email={user?.email ?? email} />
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
            {busy ? t("common.working") : t("auth.flows.invite.savePassword")}
          </button>
        </form>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen title={t(`auth.flows.${flow}.title`)} body={t(`auth.flows.${flow}.body`)}>
      <form className="space-y-4" onSubmit={onVerify}>
        <AuthEmailInput value={email} onChange={setEmail} label={t("auth.email")} />
        <AuthOtpInput value={code} onChange={setCode} label={t("auth.oneTimeCode")} />
        <button
          className="glass-strong w-full rounded-full py-3 text-sm font-medium disabled:opacity-60"
          disabled={busy || code.length < 6}
          type="submit"
        >
          {busy ? t("common.working") : t(`auth.flows.${flow}.cta`)}
        </button>
      </form>
      <p className="mt-4 text-center text-xs text-white/45">
        <Link className="underline-offset-2 hover:text-white/75 hover:underline" to="/">
          {t("auth.backToSignIn")}
        </Link>
      </p>
    </AuthScreen>
  );
}
