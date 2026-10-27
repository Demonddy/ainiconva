import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ShieldCheck } from "lucide-react";
import { supabase } from "../lib/supabase";
import { BrandLockup } from "./BrandMark";
import { useAuth } from "../hooks/useAuth";

export function MfaChallenge({ onVerified }: { onVerified: () => void }) {
  const { t } = useTranslation();
  const { signOut } = useAuth();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const token = code.replace(/\s/g, "");
    if (token.length < 6) return;
    setBusy(true);
    setError(null);
    try {
      const factors = await supabase.auth.mfa.listFactors();
      if (factors.error) throw factors.error;
      const totp = factors.data.totp.find((f) => f.status === "verified") ?? factors.data.totp[0];
      if (!totp) throw new Error(t("mfa.noFactor"));
      const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({
        factorId: totp.id,
        code: token,
      });
      if (verifyError) throw verifyError;
      onVerified();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mfa.verifyFailed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="safe-top safe-bottom mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-8">
      <form className="glass rounded-[32px] p-6 sm:p-8" onSubmit={onSubmit}>
        <BrandLockup size="sm" />
        <h1 className="mt-4 flex items-center gap-2 text-2xl font-semibold">
          <ShieldCheck className="h-6 w-6 text-emerald-200" />
          {t("mfa.challengeTitle")}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-white/70">{t("mfa.challengeBody")}</p>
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
          disabled={busy || code.length < 6}
          type="submit"
        >
          {busy ? t("common.working") : t("mfa.verify")}
        </button>
        <button
          type="button"
          className="mt-3 w-full text-center text-sm text-white/55 hover:text-white/80"
          onClick={() => void signOut()}
        >
          {t("nav.signOut")}
        </button>
      </form>
    </div>
  );
}
