import type { EmailOtpType } from "@supabase/supabase-js";
import { supabase } from "./supabase";

export {
  EMAIL_OTP_TYPES,
  isReauthRequired,
  isSafeNextPath,
  parseEmailOtpType,
  readAuthSearchParams,
  type AuthEmailFlow,
} from "./authOtpParse";

export async function verifyEmailOtp(input: {
  type: EmailOtpType;
  tokenHash?: string;
  token?: string;
  email?: string;
}) {
  const tokenHash = input.tokenHash?.trim();
  const token = input.token?.replace(/\s/g, "");
  const email = input.email?.trim();
  if (tokenHash) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: input.type });
    if (error) throw error;
    return;
  }
  if (token && email) {
    const { error } = await supabase.auth.verifyOtp({ email, token, type: input.type });
    if (error) throw error;
    return;
  }
  throw new Error("Missing verification token");
}
