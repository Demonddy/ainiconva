/** When MFA is enrolled, users must verify TOTP before protected routes; otherwise allow aal1. */
export type MfaGateState = "ok" | "challenge";

export type AalSnapshot = {
  currentLevel: string | null;
  nextLevel: string | null;
};

export function resolveMfaGateFromAal(data: AalSnapshot | null | undefined): MfaGateState {
  if (!data?.currentLevel || !data.nextLevel) return "ok";
  if (data.nextLevel === "aal2" && data.currentLevel !== "aal2") return "challenge";
  return "ok";
}

export function resolveMfaGateFallback(hasVerifiedTotp: boolean): MfaGateState {
  return hasVerifiedTotp ? "challenge" : "ok";
}
