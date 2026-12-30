import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AuthEmailInput, AuthOtpInput, AuthScreen } from "../components/AuthScreen";
import { FormSkeleton } from "../components/Skeleton";
import { useToast } from "../components/Toast";
import { useAuth } from "../hooks/useAuth";
import { readAuthSearchParams, verifyEmailOtp } from "../lib/authOtp";
import { supabase } from "../lib/supabase";

export function MagicLinkPage() {
  const { t } = useTranslation();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const { showError, showSuccess } = useToast();
  const [searchParams] = useSearchParams();
  const parsed = readAuthSearchParams(searchParams.toString());

  const [email, setEmail] = useState(parsed.email);
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [verifying, setVerifying] = useState(Boolean(parsed.tokenHash));
  const started = useRef(false);

  useEffect(() => {
    if (!parsed.tokenHash || started.current) return;
    started.current = true;
    let mounted = true;
    verifyEmailOtp({ type: "magiclink", tokenHash: parsed.tokenHash })
      .then(() => {
        if (!mounted) return;
        showSuccess(t("auth.flows.magic.success"), 5000);
        navigate("/library", { replace: true });
      })
      .catch((err: unknown) => {
        if (!mounted) return;
        setVerifying(false);
        showError(err, "errors.authLinkInvalid");
      });
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parsed.tokenHash]);

  if (!loading && user && !verifying) return <Navigate to="/library" replace />;

  async function onSend(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          shouldCreateUser: false,
          emailRedirectTo: `${window.location.origin}/auth/magic`,
        },
      });
      if (error) {
        const message = error.message.toLowerCase();
        const unknownAccount =
          message.includes("signups not allowed") ||
          message.includes("user not found") ||
          message.includes("unable to validate");
        if (!unknownAccount) throw error;
      }
      setSent(true);
      showSuccess(t("auth.flows.magic.sent"), 8000);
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
      await verifyEmailOtp({ type: "magiclink", email, token: code });
      showSuccess(t("auth.flows.magic.success"), 5000);
      navigate("/library", { replace: true });
    } catch (err) {
      showError(err, "errors.authLinkInvalid");
    } finally {
      setBusy(false);
    }
  }

  if (verifying) {
    return (
      <AuthScreen title={t("auth.flows.magic.title")} body={t("auth.flows.verifying")}>
        <FormSkeleton />
      </AuthScreen>
    );
  }

  return (
    <AuthScreen title={t("auth.flows.magic.title")} body={t("auth.flows.magic.body")}>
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
              ? t("auth.flows.magic.cta")
              : t("auth.flows.magic.send")}
        </button>
      </form>
      {sent ? (
        <button
          type="button"
          className="mt-3 w-full text-center text-sm text-white/55 hover:text-white/80"
          onClick={() => setSent(false)}
        >
          {t("auth.flows.magic.resend")}
        </button>
      ) : (
        <p className="mt-4 text-center text-xs text-white/45">
          <Link className="underline-offset-2 hover:text-white/75 hover:underline" to="/">
            {t("auth.backToSignIn")}
          </Link>
        </p>
      )}
    </AuthScreen>
  );
}
