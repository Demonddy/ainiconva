import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shield } from "lucide-react";
import { supabase } from "../lib/supabase";
import { BrandLockup } from "./BrandMark";
import { Skeleton } from "./Skeleton";
import { useAuth } from "../hooks/useAuth";

type Props = {
  onEnrolled: () => void;
  allowSkip?: boolean;
  onSkip?: () => void;
  /** Compact layout for profile/settings instead of full-screen gate. */
  inline?: boolean;
};

export function MfaEnroll({ onEnrolled, allowSkip, onSkip, inline }: Props) {
  const { t } = useTranslation();
  const { signOut } = useAuth();
  const [factorId, setFactorId] = useState("");
  const [qr, setQr] = useState("");
  const [secret, setSecret] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const listed = await supabase.auth.mfa.listFactors();
      if (!cancelled && listed.data?.totp) {
        for (const factor of listed.data.totp) {
          if (factor.status !== "verified") {
            await supabase.auth.mfa.unenroll({ factorId: factor.id }).catch(() => undefined);
          }
        }
      }
      const { data, error: enrollError } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "Authenticator",
      });
      if (cancelled) return;
      if (enrollError || !data.totp) {
        setError(enrollError?.message ?? t("mfa.enrollFailed"));
        return;
      }
      setFactorId(data.id);
      const raw = data.totp.qr_code;
      setQr(raw.startsWith("data:") ? raw : `data:image/svg+xml;utf8,${encodeURIComponent(raw)}`);
      setSecret(data.totp.secret);
    })();
    return () => {
      cancelled = true;
    };
  }, [t]);

  async function discardFactor() {
    if (!factorId) return;
    await supabase.auth.mfa.unenroll({ factorId }).catch(() => undefined);
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const token = code.replace(/\s/g, "");
    if (!factorId || token.length < 6) return;
    setBusy(true);
    setError(null);
    try {
      const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({
        factorId,
        code: token,
      });
      if (verifyError) throw verifyError;
      onEnrolled();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mfa.verifyFailed"));
    } finally {
      setBusy(false);
    }
  }

  const shell = inline ? "space-y-4" : "safe-top safe-bottom mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-8";
  const formClass = inline ? "space-y-4" : "glass rounded-[32px] p-6 sm:p-8";

  return (
    <div className={shell}>
      <form className={formClass} onSubmit={onSubmit}>
        {!inline ? <BrandLockup size="sm" /> : null}
        <h1 className={`flex items-center gap-2 font-semibold ${inline ? "text-lg" : "mt-4 text-2xl"}`}>
          <Shield className="h-6 w-6 text-sky-200" />
          {t("mfa.enrollTitle")}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-white/70">{t("mfa.enrollBody")}</p>
        {qr ? (
          <div className="mx-auto mt-5 w-fit rounded-2xl bg-white p-3">
            <img src={qr} alt={t("mfa.qrAlt")} className="h-44 w-44" />
          </div>
        ) : (
          <div className="mx-auto mt-5 w-fit" aria-busy="true">
            <Skeleton className="h-44 w-44 rounded-2xl" />
          </div>
        )}
        {secret ? (
          <p className="mt-3 break-all text-center font-mono text-[11px] text-white/55">
            {t("mfa.manualSecret")}: {secret}
          </p>
        ) : null}
        <label className="mt-5 block text-sm">
          {t("mfa.code")}
          <input
            className="mt-1 w-full rounded-2xl border border-white/20 bg-white/10 px-3 py-2.5 tracking-[0.3em] outline-none"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={8}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/[^\d]/g, ""))}
            required
          />
        </label>
        {error ? <p className="mt-3 text-sm text-rose-200">{error}</p> : null}
        <button
          className="glass-strong mt-5 w-full rounded-full py-3 text-sm font-medium disabled:opacity-60"
          disabled={busy || !factorId || code.length < 6}
          type="submit"
        >
          {busy ? t("common.working") : t("mfa.enable")}
        </button>
        {allowSkip ? (
          <button
            type="button"
            className="mt-3 w-full text-center text-sm text-white/55 hover:text-white/80"
            onClick={() => {
              void discardFactor();
              onSkip?.();
            }}
          >
            {inline ? t("common.cancel") : t("mfa.skip")}
          </button>
        ) : !inline ? (
          <button
            type="button"
            className="mt-3 w-full text-center text-sm text-white/55 hover:text-white/80"
            onClick={async () => {
              await discardFactor();
              await signOut();
            }}
          >
            {t("nav.signOut")}
          </button>
        ) : null}
      </form>
    </div>
  );
}
