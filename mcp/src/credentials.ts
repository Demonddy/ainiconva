import { mkdir, readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

export type StoredCredentials = {
  appUrl: string;
  apiUrl: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
};

const FILE_NAME = "credentials.json";

export function credentialsPath() {
  if (process.platform === "win32") {
    const base = process.env.APPDATA || join(homedir(), "AppData", "Roaming");
    return join(base, "ainiconva", FILE_NAME);
  }
  return join(homedir(), ".config", "ainiconva", FILE_NAME);
}

export async function loadCredentials(): Promise<StoredCredentials | null> {
  try {
    const raw = await readFile(credentialsPath(), "utf8");
    const parsed = JSON.parse(raw) as StoredCredentials;
    if (!parsed.accessToken || !parsed.apiUrl) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function saveCredentials(creds: StoredCredentials) {
  const path = credentialsPath();
  await mkdir(join(path, ".."), { recursive: true });
  await writeFile(path, JSON.stringify(creds, null, 2), { mode: 0o600 });
}

export type RuntimeConfig = {
  VITE_SUPABASE_URL: string;
  VITE_SUPABASE_PUBLISHABLE_KEY: string;
  VITE_MCP_API_URL: string;
  VITE_MCP_REMOTE_URL?: string;
};

export async function fetchRuntimeConfig(appUrl: string): Promise<RuntimeConfig> {
  const base = appUrl.replace(/\/$/, "");
  const response = await fetch(`${base}/runtime-config.json`, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Could not load ${base}/runtime-config.json (${response.status})`);
  }
  const json = (await response.json()) as Partial<RuntimeConfig>;
  if (!json.VITE_SUPABASE_URL || !json.VITE_SUPABASE_PUBLISHABLE_KEY || !json.VITE_MCP_API_URL) {
    throw new Error("App runtime config is incomplete. Check Worker variables.");
  }
  return json as RuntimeConfig;
}
