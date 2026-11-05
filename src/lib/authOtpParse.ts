import type { EmailOtpType } from "@supabase/supabase-js";

export const EMAIL_OTP_TYPES = [
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
] as const satisfies readonly EmailOtpType[];

export type AuthEmailFlow = "signup" | "invite" | "email_change";

export function parseEmailOtpType(value: string | null | undefined): EmailOtpType | null {
  if (!value) return null;
  return (EMAIL_OTP_TYPES as readonly string[]).includes(value) ? (value as EmailOtpType) : null;
}

export function readAuthSearchParams(search: string) {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  return {
    tokenHash: (params.get("token_hash") ?? params.get("tokenHash") ?? "").trim(),
    type: parseEmailOtpType(params.get("type")),
    email: (params.get("email") ?? "").trim(),
  };
}

export function isReauthRequired(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { code?: string; message?: string };
  const code = (e.code ?? "").toLowerCase();
  const message = (e.message ?? "").toLowerCase();
  return (
    code === "reauthentication_needed" ||
    code.includes("reauth") ||
    message.includes("reauthentication") ||
    message.includes("reauthenticate")
  );
}

export function isSafeNextPath(value: string | null | undefined): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return null;
  if (value.includes("\\") || value.includes("://") || value.includes("@")) return null;
  if (/[\u0000-\u001F\u007F\s]/.test(value)) return null;
  return value;
}
