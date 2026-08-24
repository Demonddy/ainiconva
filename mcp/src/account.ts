import { createClient } from "@supabase/supabase-js";
import { createApiClient, type ApiCall } from "./apiClient.js";
import {
  flagValue,
  loadConfig,
  patchConfig,
  resolveAppUrl,
  type AiniconvaConfig,
} from "./config.js";

export type RuntimeConfig = {
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_PUBLISHABLE_KEY?: string;
  VITE_MCP_API_URL?: string;
};

export async function fetchRuntimeConfig(appUrl: string): Promise<RuntimeConfig> {
  const res = await fetch(`${appUrl.replace(/\/$/, "")}/runtime-config.json`);
  if (!res.ok) {
    throw new Error(`Could not load ${appUrl}/runtime-config.json (${res.status})`);
  }
  return (await res.json()) as RuntimeConfig;
}

function jwtEmail(token: string): string | undefined {
  try {
    const part = token.split(".")[1];
    if (!part) return undefined;
    const json = Buffer.from(part, "base64url").toString("utf8");
    const payload = JSON.parse(json) as { email?: string; exp?: number };
    return typeof payload.email === "string" ? payload.email : undefined;
  } catch {
    return undefined;
  }
}

function jwtExpired(token: string, skewSeconds = 60): boolean {
  try {
    const part = token.split(".")[1];
    if (!part) return true;
    const json = Buffer.from(part, "base64url").toString("utf8");
    const payload = JSON.parse(json) as { exp?: number };
    if (!payload.exp) return false;
    return payload.exp * 1000 < Date.now() + skewSeconds * 1000;
  } catch {
    return true;
  }
}

export async function storeBrowserSession(input: {
  appUrl: string;
  mcpApiUrl: string;
  supabaseUrl: string;
  supabasePublishableKey: string;
  accessToken: string;
  refreshToken: string;
}) {
  return patchConfig({
    appUrl: input.appUrl,
    mcpApiUrl: input.mcpApiUrl,
    supabaseUrl: input.supabaseUrl,
    supabasePublishableKey: input.supabasePublishableKey,
    accessToken: input.accessToken,
    refreshToken: input.refreshToken,
    pat: undefined,
    email: jwtEmail(input.accessToken),
  });
}

export async function storePat(input: { appUrl: string; mcpApiUrl: string; pat: string }) {
  return patchConfig({
    appUrl: input.appUrl,
    mcpApiUrl: input.mcpApiUrl,
    pat: input.pat,
    accessToken: undefined,
    refreshToken: undefined,
    email: undefined,
  });
}

export async function clearAccountTokens() {
  const current = await loadConfig();
  if (!current) return;
  await patchConfig({
    ...current,
    accessToken: undefined,
    refreshToken: undefined,
    pat: undefined,
    email: undefined,
  });
}

async function refreshAccessToken(config: AiniconvaConfig): Promise<AiniconvaConfig> {
  if (!config.supabaseUrl || !config.supabasePublishableKey || !config.refreshToken) {
    throw new Error("Session expired. Run: npx ainiconva login");
  }
  const supabase = createClient(config.supabaseUrl, config.supabasePublishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.auth.refreshSession({
    refresh_token: config.refreshToken,
  });
  if (error || !data.session?.access_token) {
    throw new Error("Session expired. Run: npx ainiconva login");
  }
  return patchConfig({
    accessToken: data.session.access_token,
    refreshToken: data.session.refresh_token ?? config.refreshToken,
    email: data.session.user.email ?? jwtEmail(data.session.access_token),
  });
}

export async function resolveAccount(argv: string[]): Promise<{
  appUrl: string;
  apiUrl: string;
  token: string;
  email?: string;
  callApi: ApiCall;
}> {
  const appUrl = await resolveAppUrl(argv);
  const envPat = process.env.AINICONVA_TOKEN?.trim() || "";
  const envApi = process.env.AINICONVA_URL?.trim() || "";
  const flagPat = flagValue(argv, ["--token"]);
  const flagApi = flagValue(argv, ["--api-url"]);

  if (envPat && envApi) {
    return { appUrl, apiUrl: envApi.replace(/\/$/, ""), token: envPat, callApi: createApiClient(envApi, envPat) };
  }

  let config = await loadConfig();
  const pat = flagPat || config?.pat || "";
  let apiUrl = flagApi || envApi || config?.mcpApiUrl || "";

  if (pat) {
    if (!apiUrl) {
      const runtime = await fetchRuntimeConfig(appUrl);
      apiUrl = runtime.VITE_MCP_API_URL ?? "";
    }
    if (!apiUrl) throw new Error("Missing MCP API URL. Pass --api-url or set AINICONVA_URL.");
    if (flagPat) await storePat({ appUrl, mcpApiUrl: apiUrl, pat });
    return { appUrl, apiUrl: apiUrl.replace(/\/$/, ""), token: pat, callApi: createApiClient(apiUrl, pat) };
  }

  if (!config?.accessToken) {
    throw new Error("Not signed in. Run: npx ainiconva login --app-url https://YOUR_APP");
  }

  if (!apiUrl) {
    const runtime = await fetchRuntimeConfig(appUrl);
    apiUrl = runtime.VITE_MCP_API_URL ?? config.mcpApiUrl ?? "";
  }
  if (!apiUrl) throw new Error("Missing MCP API URL from runtime-config.json");

  if (jwtExpired(config.accessToken)) {
    config = await refreshAccessToken({ ...config, appUrl, mcpApiUrl: apiUrl });
  }

  const token = config.accessToken!;
  return {
    appUrl,
    apiUrl: apiUrl.replace(/\/$/, ""),
    token,
    email: config.email ?? jwtEmail(token),
    callApi: createApiClient(apiUrl, token),
  };
}
