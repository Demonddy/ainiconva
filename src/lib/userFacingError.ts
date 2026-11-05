import i18n from "../i18n";

function isTechnicalMessage(message: string) {
  const lower = message.toLowerCase();
  return (
    message.length > 140 ||
    lower.includes("unexpected token") ||
    lower.includes("<!doctype") ||
    lower.includes("is not valid json") ||
    lower.includes("syntaxerror") ||
    lower.includes("typeerror") ||
    lower.includes("referenceerror") ||
    /^failed to fetch$/i.test(message.trim())
  );
}

export function userFacingError(err: unknown, fallbackKey = "errors.serverUnavailable"): string {
  const fallback = i18n.t(fallbackKey);

  if (!(err instanceof Error)) return fallback;

  const message = err.message.trim();
  if (!message) return fallback;

  const lower = message.toLowerCase();

  if (
    lower === "failed to fetch" ||
    lower.includes("networkerror") ||
    lower.includes("network request failed") ||
    lower.includes("load failed")
  ) {
    return i18n.t("errors.networkOffline");
  }

  if (
    lower.includes("unexpected token '<'") ||
    lower.includes("<!doctype") ||
    lower.includes("is not valid json") ||
    (lower.includes("unexpected token") && lower.includes("json"))
  ) {
    return i18n.t("errors.serverUnavailable");
  }

  if (lower.includes("invalid login credentials")) {
    return i18n.t("errors.invalidCredentials");
  }

  if (
    lower.includes("token has expired") ||
    lower.includes("otp_expired") ||
    lower.includes("invalid or expired") ||
    lower.includes("email link is invalid")
  ) {
    return i18n.t("errors.authLinkInvalid");
  }

  if (
    lower.includes("weak_password") ||
    lower.includes("weak password") ||
    lower.includes("known to be weak") ||
    lower.includes("password should be at least") ||
    err.name === "WeakPasswordError"
  ) {
    return i18n.t("errors.weakPassword");
  }

  if (isTechnicalMessage(message)) return fallback;

  return message;
}

export async function readJsonBody<T extends Record<string, unknown>>(res: Response): Promise<T> {
  const text = await res.text();
  if (!text.trim()) return {} as T;
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(i18n.t("errors.serverUnavailable"));
  }
}
