export const LOCALES = [
  "en",
  "es",
  "zh-CN",
  "fr",
  "de",
  "ja",
  "pt-BR",
  "ko",
  "ar",
  "hi",
  "ru",
] as const;

export type AppLocale = (typeof LOCALES)[number];

export const LOCALE_LABELS: Record<AppLocale, string> = {
  en: "English",
  es: "Español",
  "zh-CN": "简体中文",
  fr: "Français",
  de: "Deutsch",
  ja: "日本語",
  "pt-BR": "Português",
  ko: "한국어",
  ar: "العربية",
  hi: "हिन्दी",
  ru: "Русский",
};

export const LOCALE_STORAGE_KEY = "ainiconva:locale";

export function isAppLocale(value: string): value is AppLocale {
  return (LOCALES as readonly string[]).includes(value);
}

export function normalizeLocale(value: string | null | undefined): AppLocale {
  if (!value) return "en";
  const trimmed = value.trim();
  if (isAppLocale(trimmed)) return trimmed;
  const lower = trimmed.toLowerCase().replaceAll("_", "-");
  if (isAppLocale(lower)) return lower as AppLocale;
  if (lower.startsWith("zh")) return "zh-CN";
  if (lower.startsWith("pt")) return "pt-BR";
  const base = lower.split("-")[0] ?? "";
  const match = LOCALES.find((locale) => locale.toLowerCase() === base || locale.toLowerCase().startsWith(`${base}-`));
  return match ?? "en";
}

export function localeDir(locale: string): "rtl" | "ltr" {
  return normalizeLocale(locale) === "ar" ? "rtl" : "ltr";
}

export function applyDocumentLang(lng: string) {
  const locale = normalizeLocale(lng);
  document.documentElement.lang = locale;
  document.documentElement.dir = localeDir(locale);
}
