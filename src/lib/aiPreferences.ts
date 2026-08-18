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
    case "custom":
      return (custom || "").replace(/\/$/, "");
    default:
      return "https://api.openai.com/v1";
  }
}
