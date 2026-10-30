import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { supabase } from "../lib/supabase";
import { resolveMfaGateFallback, resolveMfaGateFromAal, type MfaGateState } from "../lib/mfaGate";
import { MfaChallenge } from "./MfaChallenge";

export function MfaGate({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const [gate, setGate] = useState<MfaGateState | "loading">("loading");

  const refresh = useCallback(async () => {
    const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (!error && data) {
      setGate(resolveMfaGateFromAal(data));
      return;
    }
    const factors = await supabase.auth.mfa.listFactors();
    const verified = factors.data?.totp.some((factor) => factor.status === "verified") ?? false;
    setGate(resolveMfaGateFallback(verified));
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  if (gate === "loading") {
    return <div className="grid min-h-dvh place-items-center text-white/70">{t("common.loading")}</div>;
  }
  if (gate === "challenge") return <MfaChallenge onVerified={() => void refresh()} />;
  return <>{children}</>;
}
