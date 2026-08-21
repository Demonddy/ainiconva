import { mkdir, readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

export type AiniconvaConfig = {
  appUrl: string;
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
    console.error("  npx @ainiconva/mcp login --app-url https://YOUR_APP.workers.dev");
    console.error("Or set AINICONVA_APP_URL in MCP config / shell.");
    process.exit(1);
  }
  return appUrl.replace(/\/$/, "");
}
