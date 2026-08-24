import { spawn, exec, type SpawnOptions } from "node:child_process";
import { mcpRemoteEndpoint, resolveAppUrl, saveConfig } from "./config.js";

function spawnInherit(command: string, args: string[], options: SpawnOptions = {}) {
  return new Promise<number>((resolve, reject) => {
    const child = spawn(command, args, {
      stdio: "inherit",
      shell: process.platform === "win32",
      env: process.env,
      ...options,
    });
    child.on("error", reject);
    child.on("exit", (code) => resolve(code ?? 0));
  });
}

export function openBrowser(url: string) {
  const escaped = url.replace(/"/g, '\\"');
  const cmd =
    process.platform === "win32"
      ? `start "" "${escaped}"`
      : process.platform === "darwin"
        ? `open "${escaped}"`
        : `xdg-open "${escaped}"`;
  exec(cmd, () => undefined);
}

/** OAuth PKCE login — same flow as Cursor remote MCP / wrangler (browser → localhost callback). */
export async function runOAuthLogin(argv: string[]) {
  const appUrl = await resolveAppUrl(argv);
  await saveConfig({ appUrl });
  const remoteUrl = mcpRemoteEndpoint(appUrl);

  console.error(`Ainiconva MCP login\nRemote: ${remoteUrl}\n`);
  console.error("Opening browser for OAuth sign-in (PKCE)…\n");

  const code = await spawnInherit("npx", ["-y", "mcp-remote-client", remoteUrl]);
  if (code !== 0) {
    console.error("\nLogin did not complete. Try again or use remote URL in your client:");
    console.error(`  ${remoteUrl}`);
    process.exit(code);
  }

  console.error("\nSigned in. OAuth tokens saved by mcp-remote (~/.mcp-auth/).");
  console.error("Add to MCP config:");
  console.error(`  npx -y ainiconva  (with AINICONVA_APP_URL=${appUrl})`);
}

/** Stdio MCP proxy → remote /mcp with stored OAuth (via mcp-remote). */
export async function runRemoteMcpProxy(argv: string[]) {
  const appUrl = await resolveAppUrl(argv);
  const remoteUrl = mcpRemoteEndpoint(appUrl);
  const code = await spawnInherit("npx", ["-y", "mcp-remote", remoteUrl]);
  process.exit(code);
}

/** Optional: open Connect page for users who prefer in-app instructions. */
export async function openConnectPage(argv: string[]) {
  const appUrl = await resolveAppUrl(argv);
  const url = `${appUrl}/settings`;
  console.error(`Opening ${url}`);
  openBrowser(url);
}
