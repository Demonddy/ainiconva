export const PASSWORD_MIN_LENGTH = 12;

const COMMON = new Set(
  [
    "password",
    "password1",
    "password12",
    "password123",
    "passw0rd",
    "12345678",
    "123456789",
    "1234567890",
    "123456789012",
    "qwerty123456",
    "qwertyuiop",
    "letmein",
    "welcome",
    "welcome1",
    "admin123",
    "iloveyou",
    "monkey123",
    "dragon123",
    "abc123456789",
    "ainiconva",
    "ainiconva123",
  ].map((w) => w.toLowerCase()),
);

export type PasswordRuleId = "length" | "lower" | "upper" | "digit" | "special" | "common" | "email";

export type PasswordRule = {
  id: PasswordRuleId;
  ok: boolean;
};

export function passwordRules(password: string, email = ""): PasswordRule[] {
  const value = password;
  const lower = value.toLowerCase();
  const local = email.split("@")[0]?.toLowerCase() ?? "";
  const hasEmailPart = local.length >= 3 && lower.includes(local);
  return [
    { id: "length", ok: value.length >= PASSWORD_MIN_LENGTH },
    { id: "lower", ok: /[a-z]/.test(value) },
    { id: "upper", ok: /[A-Z]/.test(value) },
    { id: "digit", ok: /\d/.test(value) },
    { id: "special", ok: /[^A-Za-z0-9]/.test(value) },
    { id: "common", ok: value.length > 0 && !COMMON.has(lower) && !/^(.)\1+$/.test(value) },
    { id: "email", ok: !hasEmailPart },
  ];
}

export function isStrongPassword(password: string, email = "") {
  return passwordRules(password, email).every((rule) => rule.ok);
}

export function assertStrongPassword(password: string, email = "") {
  if (!isStrongPassword(password, email)) {
    const err = new Error("weak_password");
    err.name = "WeakPasswordError";
    throw err;
  }
}
