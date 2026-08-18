export type AiProvider = "openai" | "openrouter" | "xai" | "custom";

export type AiPreferences = {
  provider: AiProvider;
  model: string;
  apiKey: string;
  baseUrl: string;
};

const KEY = "ainiconva:ai-preferences";

const defaults: AiPreferences = {
  provider: "openai",
  model: "gpt-4o-mini",
  apiKey: "",
  baseUrl: "",
};

export function loadAiPreferences(): AiPreferences {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...defaults };
    return { ...defaults, ...(JSON.parse(raw) as Partial<AiPreferences>) };
  } catch {
    return { ...defaults };
  }
}

export function saveAiPreferences(prefs: AiPreferences) {
  localStorage.setItem(KEY, JSON.stringify(prefs));
}

export function providerBaseUrl(provider: AiProvider, custom?: string) {
  switch (provider) {
    case "openrouter":
      return "https://openrouter.ai/api/v1";
    case "xai":
      return "https://api.x.ai/v1";
    case "custom": {
      const url = (custom || "").trim().replace(/\/$/, "");
      if (!isSafeAiBaseUrl(url)) return "";
      return url;
    }
    default:
      return "https://api.openai.com/v1";
  }
}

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
