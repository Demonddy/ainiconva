import { createServer } from "node:http";
import { randomBytes } from "node:crypto";
import { fetchRuntimeConfig, storeBrowserSession, storePat } from "./account.js";
import { flagValue, resolveAppUrl } from "./config.js";
import { openBrowser } from "./oauth-proxy.js";

function pickPort() {
  return 8400 + Math.floor(Math.random() * 80);
}

function htmlPage(title: string, body: string) {
  return `<!doctype html><html><head><meta charset="utf-8"/><title>${title}</title>
<style>body{font-family:system-ui,sans-serif;background:#070b18;color:#f4f6ff;display:grid;min-height:100vh;place-items:center;margin:0}
main{max-width:28rem;padding:1.5rem;border:1px solid rgba(255,255,255,.2);border-radius:1.25rem;background:rgba(255,255,255,.08)}</style>
</head><body><main><h1>${title}</h1><p>${body}</p></main></body></html>`;
}

/** Browser sign-in for terminal commands (localhost callback). */
export async function runAccountLogin(argv: string[]) {
  const tokenFlag = flagValue(argv, ["--token"]);
  const appUrl = await resolveAppUrl(argv);
  const runtime = await fetchRuntimeConfig(appUrl);
  const mcpApiUrl = flagValue(argv, ["--api-url"]) || runtime.VITE_MCP_API_URL || "";
  if (!mcpApiUrl) {
    throw new Error("runtime-config.json is missing VITE_MCP_API_URL");
  }

  if (tokenFlag) {
    await storePat({ appUrl, mcpApiUrl, pat: tokenFlag });
    console.log("Signed in with a personal access token.");
    console.log(`API: ${mcpApiUrl}`);
    return;
  }

  const supabaseUrl = runtime.VITE_SUPABASE_URL ?? "";
  const supabasePublishableKey = runtime.VITE_SUPABASE_PUBLISHABLE_KEY ?? "";
  if (!supabaseUrl || !supabasePublishableKey) {
    throw new Error("runtime-config.json is missing Supabase public config");
  }

  const state = randomBytes(16).toString("hex");
  const port = pickPort();
  const origin = appUrl.replace(/\/$/, "");

  const session = await new Promise<{ accessToken: string; refreshToken: string }>((resolve, reject) => {
    const server = createServer((req, res) => {
      const url = new URL(req.url ?? "/", `http://127.0.0.1:${port}`);
      if (req.method !== "GET" || url.pathname !== "/callback") {
        res.writeHead(404);
        res.end();
        return;
      }

      const gotState = url.searchParams.get("state") ?? "";
      const accessToken = url.searchParams.get("access_token") ?? "";
      const refreshToken = url.searchParams.get("refresh_token") ?? "";
      if (gotState !== state || !accessToken || !refreshToken) {
        res.writeHead(400, { "Content-Type": "text/html; charset=utf-8" });
        res.end(htmlPage("Ainiconva", "Login failed. Close this tab and run the command again."));
        return;
      }

      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(htmlPage("Ainiconva", "Signed in. You can close this tab and return to the terminal."));
      server.close();
      resolve({ accessToken, refreshToken });
    });

    server.on("error", reject);
    server.listen(port, "127.0.0.1", () => {
      const loginUrl = `${origin}/connect/cli?port=${port}&st=${state}`;
      console.error("Opening browser to sign in to your Ainiconva cloud account…");
      console.error(loginUrl);
      openBrowser(loginUrl);
    });

    setTimeout(() => {
      server.close();
      reject(new Error("Login timed out. Run the command again."));
    }, 5 * 60 * 1000);
  });

  const saved = await storeBrowserSession({
    appUrl,
    mcpApiUrl,
    supabaseUrl,
    supabasePublishableKey,
    accessToken: session.accessToken,
    refreshToken: session.refreshToken,
  });
  console.log(`Signed in${saved.email ? ` as ${saved.email}` : ""}.`);
  console.log("Try: npx ainiconva list");
}
