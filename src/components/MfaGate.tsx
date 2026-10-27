import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { supabase } from "../lib/supabase";
import { MfaChallenge } from "./MfaChallenge";
import { MfaEnroll } from "./MfaEnroll";

type Gate = "loading" | "ok" | "challenge" | "enroll";

export function MfaGate({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const [gate, setGate] = useState<Gate>("loading");

  const refresh = useCallback(async () => {
    const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (error || !data) {
      const factors = await supabase.auth.mfa.listFactors();
      const verified = factors.data?.totp.some((factor) => factor.status === "verified");
      setGate(verified ? "challenge" : "enroll");
      return;
    }
    if (data.nextLevel === "aal2" && data.currentLevel !== "aal2") {
      setGate("challenge");
      return;
    }
    if (data.currentLevel !== "aal2") {
      setGate("enroll");
      return;
    }
    setGate("ok");
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  if (gate === "loading") {
    return <div className="grid min-h-dvh place-items-center text-white/70">{t("common.loading")}</div>;
  }
  if (gate === "challenge") return <MfaChallenge onVerified={() => void refresh()} />;
  if (gate === "enroll") return <MfaEnroll onEnrolled={() => void refresh()} />;
  return <>{children}</>;
}
