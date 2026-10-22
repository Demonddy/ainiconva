import i18n from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import { initReactI18next } from "react-i18next";
import { BRAND } from "./brand";
import {
  applyDocumentLang,
  isAppLocale,
  LOCALE_STORAGE_KEY,
  LOCALES,
  normalizeLocale,
  type AppLocale,
} from "./locales";

const uiModules = import.meta.glob("./locales/*.json", { eager: true, import: "default" }) as Record<
  string,
  Record<string, unknown>
>;
const privacyModules = import.meta.glob("./privacy/*.json", { eager: true, import: "default" }) as Record<
  string,
  Record<string, unknown>
>;
const termsModules = import.meta.glob("./terms/*.json", { eager: true, import: "default" }) as Record<
  string,
  Record<string, unknown>
>;
const cookiesModules = import.meta.glob("./cookies/*.json", { eager: true, import: "default" }) as Record<
  string,
  Record<string, unknown>
>;
const supportModules = import.meta.glob("./support/*.json", { eager: true, import: "default" }) as Record<
  string,
  Record<string, unknown>
>;

type Bundle = {
  translation?: Record<string, unknown>;
  privacy?: Record<string, unknown>;
  terms?: Record<string, unknown>;
  cookies?: Record<string, unknown>;
  support?: Record<string, unknown>;
};

function localeFromPath(path: string): AppLocale | null {
  const file = path.split("/").pop()?.replace(/\.json$/, "") ?? "";
  return isAppLocale(file) ? file : null;
}

function mergeNs(
  resources: Record<string, Bundle>,
  modules: Record<string, Record<string, unknown>>,
  ns: keyof Bundle,
) {
  for (const [path, data] of Object.entries(modules)) {
    const locale = localeFromPath(path);
    if (!locale) continue;
    resources[locale] = { ...resources[locale], [ns]: data };
  }
}

function buildResources() {
  const resources: Record<string, Bundle> = {};

  mergeNs(resources, uiModules, "translation");
  mergeNs(resources, privacyModules, "privacy");
  mergeNs(resources, termsModules, "terms");
  mergeNs(resources, cookiesModules, "cookies");
  mergeNs(resources, supportModules, "support");

  // Legal docs: English is official; fall back for locales without translations.
  const en = resources.en;
  if (en) {
    for (const locale of LOCALES) {
      if (locale === "en") continue;
      const bundle = resources[locale] ?? {};
      resources[locale] = {
        ...bundle,
        terms: bundle.terms ?? en.terms,
        cookies: bundle.cookies ?? en.cookies,
        support: bundle.support ?? en.support,
      };
    }
  }

  for (const locale of LOCALES) {
    const bundle = resources[locale];
    if (!bundle) continue;
    const lower = locale.toLowerCase();
    if (lower !== locale) resources[lower] = bundle;
  }
  if (resources["zh-CN"]) {
    resources.zh = resources["zh-CN"];
    resources["zh-Hans"] = resources["zh-CN"];
  }
  if (resources["pt-BR"]) {
    resources.pt = resources["pt-BR"];
  }

  return resources;
}

export async function initI18n() {
  await i18n.use(LanguageDetector).use(initReactI18next).init({
    resources: buildResources(),
    ns: ["translation", "privacy", "terms", "cookies", "support"],
    defaultNS: "translation",
    fallbackLng: "en",
    supportedLngs: [...LOCALES, "zh-cn", "pt-br", "zh", "zh-Hans", "pt"],
    nonExplicitSupportedLngs: false,
    load: "currentOnly",
    lowerCaseLng: false,
    interpolation: {
      escapeValue: false,
      defaultVariables: { brand: BRAND },
    },
    react: { useSuspense: false },
    detection: {
      order: ["localStorage", "navigator"],
      caches: [],
      lookupLocalStorage: LOCALE_STORAGE_KEY,
      convertDetectedLanguage: (lng) => normalizeLocale(lng),
    },
  });

  const locale = normalizeLocale(i18n.resolvedLanguage ?? i18n.language);
  if (locale !== i18n.language) {
    await i18n.changeLanguage(locale);
  }
  applyDocumentLang(locale);
  document.title = i18n.t("meta.title", { brand: BRAND });
  return i18n;
}

export async function changeAppLanguage(lng: string, options?: { persistProfile?: boolean }) {
  const locale = normalizeLocale(lng);
  await i18n.changeLanguage(locale);
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    /* private mode */
  }
  applyDocumentLang(locale);
  document.title = i18n.t("meta.title", { brand: BRAND });
  if (options?.persistProfile) {
    try {
      const { updateProfileLocale } = await import("../lib/profile");
      await updateProfileLocale(locale);
    } catch {
      /* signed-out or network */
    }
  }
}

export function storedLocale(): AppLocale | null {
  try {
    const value = localStorage.getItem(LOCALE_STORAGE_KEY);
    return value ? normalizeLocale(value) : null;
  } catch {
    return null;
  }
}

export async function syncLocaleFromProfile(profileLocale: string | null | undefined) {
  const stored = storedLocale();
  if (stored) {
    await changeAppLanguage(stored, { persistProfile: true });
    return;
  }
  if (profileLocale) {
    await changeAppLanguage(profileLocale, { persistProfile: false });
  }
}

export { i18n };
export default i18n;
