export type AiProvider = "openai" | "openrouter" | "xai" | "custom" | "local";

export type AiPreferences = {
  provider: AiProvider;
  model: string;
  apiKey: string;
  baseUrl: string;
};

const KEY = "ainiconva:ai-preferences";

export const LOCAL_AI_DEFAULT_BASE = "http://127.0.0.1:11434/v1";
export const LOCAL_AI_DEFAULT_MODEL = "llama3.2";

const defaults: AiPreferences = {
  provider: "openai",
  model: "gpt-4o-mini",
  apiKey: "",
  baseUrl: "",
};

const providers: AiProvider[] = ["openai", "openrouter", "xai", "custom", "local"];

export function isAiProvider(value: unknown): value is AiProvider {
  return typeof value === "string" && providers.includes(value as AiProvider);
}

/** Provider keys stay in memory for the tab. Never write them to localStorage. */
export function preferencesForStorage(prefs: AiPreferences): AiPreferences {
  return { ...prefs, apiKey: "" };
}

export function loadAiPreferences(): AiPreferences {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...defaults };
    const parsed = JSON.parse(raw) as Partial<AiPreferences>;
    const next = preferencesForStorage({
      ...defaults,
      ...parsed,
      provider: isAiProvider(parsed.provider) ? parsed.provider : defaults.provider,
    });
    if (typeof parsed.apiKey === "string" && parsed.apiKey.length > 0) {
      localStorage.setItem(KEY, JSON.stringify(next));
    }
    return next;
  } catch {
    return { ...defaults };
  }
}

export function saveAiPreferences(prefs: AiPreferences) {
  localStorage.setItem(KEY, JSON.stringify(preferencesForStorage(prefs)));
}

export function providerBaseUrl(provider: AiProvider, custom?: string) {
  switch (provider) {
    case "openrouter":
      return "https://openrouter.ai/api/v1";
    case "xai":
      return "https://api.x.ai/v1";
    case "local": {
      const url = (custom || LOCAL_AI_DEFAULT_BASE).trim().replace(/\/$/, "");
      if (!isLoopbackAiBaseUrl(url)) return "";
      return url;
    }
    case "custom": {
      const url = (custom || "").trim().replace(/\/$/, "");
      if (!isSafeAiBaseUrl(url)) return "";
      return url;
    }
    default:
      return "https://api.openai.com/v1";
  }
}

/** Public HTTPS hosts only — never loopback, LAN, or metadata. Used by the cloud continue-chat path. */
export function isSafeAiBaseUrl(raw: string) {
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:") return false;
    if (url.username || url.password) return false;
    if (url.port && url.port !== "443") return false;
    const host = url.hostname.toLowerCase();
    if (host.includes(":")) return false;
    if (
      host === "localhost" ||
      host.endsWith(".local") ||
      /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.|169\.254\.|0\.0\.0\.0)/.test(host)
    ) {
      return false;
    }
    return /^[a-z0-9.-]+\.[a-z]{2,}$/.test(host);
  } catch {
    return false;
  }
}

function isLoopbackHost(host: string) {
  const h = host.toLowerCase().replace(/^\[|\]$/g, "");
  return h === "localhost" || h === "127.0.0.1" || h === "::1";
}

/**
 * Browser-only local LLM endpoints (Ollama, LM Studio, llama.cpp).
 * The Edge Function must never fetch these — that would be SSRF.
 */
export function isLoopbackAiBaseUrl(raw: string) {
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;
    if (url.username || url.password) return false;
    if (!isLoopbackHost(url.hostname)) return false;
    if (url.port) {
      const port = Number(url.port);
      if (!Number.isInteger(port) || port < 1 || port > 65535) return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function usesLocalAi(prefs: Pick<AiPreferences, "provider">) {
  return prefs.provider === "local";
}
