import { mkdir, readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

export type AiniconvaConfig = {
  appUrl: string;
  mcpApiUrl?: string;
  supabaseUrl?: string;
  supabasePublishableKey?: string;
  /** Supabase access token from browser login */
  accessToken?: string;
  refreshToken?: string;
  /** Personal access token (ain_live_…) */
  pat?: string;
  email?: string;
};

const FILE_NAME = "config.json";

export function configPath() {
  if (process.platform === "win32") {
    const base = process.env.APPDATA || join(homedir(), "AppData", "Roaming");
    return join(base, "ainiconva", FILE_NAME);
  }
  return join(homedir(), ".config", "ainiconva", FILE_NAME);
}

export async function loadConfig(): Promise<AiniconvaConfig | null> {
  try {
    const raw = await readFile(configPath(), "utf8");
    const parsed = JSON.parse(raw) as AiniconvaConfig;
    return parsed.appUrl ? parsed : null;
  } catch {
    return null;
  }
}

export async function saveConfig(config: AiniconvaConfig) {
  const path = configPath();
  await mkdir(join(path, ".."), { recursive: true });
  await writeFile(path, JSON.stringify(config, null, 2), { mode: 0o600 });
}

export async function patchConfig(patch: Partial<AiniconvaConfig>) {
  const current = (await loadConfig()) ?? { appUrl: patch.appUrl ?? "" };
  const next: AiniconvaConfig = { ...current, ...patch };
  if (!next.appUrl) throw new Error("appUrl missing");
  await saveConfig(next);
  return next;
}

export function mcpRemoteEndpoint(appUrl: string) {
  return `${appUrl.replace(/\/$/, "")}/mcp`;
}

export async function resolveAppUrl(argv: string[]): Promise<string> {
  let appUrl = process.env.AINICONVA_APP_URL?.trim() || "";
  for (let i = 0; i < argv.length; i++) {
    if ((argv[i] === "--app-url" || argv[i] === "-a") && argv[i + 1]) {
      appUrl = argv[++i].trim();
    }
  }
  if (!appUrl) {
    const saved = await loadConfig();
    appUrl = saved?.appUrl ?? "";
  }
  if (!appUrl) {
    console.error("Set your Ainiconva app URL:");
    console.error("  npx ainiconva login --app-url https://YOUR_APP.workers.dev");
    console.error("Or set AINICONVA_APP_URL in MCP config / shell.");
    process.exit(1);
  }
  return appUrl.replace(/\/$/, "");
}

export function flagValue(argv: string[], names: string[]): string {
  for (let i = 0; i < argv.length; i++) {
    if (names.includes(argv[i]) && argv[i + 1]) return argv[++i].trim();
    for (const name of names) {
      if (argv[i]?.startsWith(`${name}=`)) return argv[i].slice(name.length + 1).trim();
    }
  }
  return "";
}

export function hasFlag(argv: string[], names: string[]): boolean {
  return argv.some((arg) => names.includes(arg));
}

export function flagValues(argv: string[], names: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    if (names.includes(argv[i]) && argv[i + 1] && !argv[i + 1].startsWith("-")) {
      out.push(argv[++i].trim());
      continue;
    }
    for (const name of names) {
      if (argv[i]?.startsWith(`${name}=`)) out.push(argv[i].slice(name.length + 1).trim());
    }
  }
  return out.filter(Boolean);
}
