import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { exec } from "node:child_process";
import { createClient } from "@supabase/supabase-js";
import {
  fetchRuntimeConfig,
  loadCredentials,
  saveCredentials,
  type StoredCredentials,
} from "./credentials.js";

function openBrowser(url: string) {
  const escaped = url.replace(/"/g, '\\"');
  const cmd =
    process.platform === "win32"
      ? `start "" "${escaped}"`
      : process.platform === "darwin"
        ? `open "${escaped}"`
        : `xdg-open "${escaped}"`;
  exec(cmd, () => undefined);
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

export async function refreshCredentialsIfNeeded(creds: StoredCredentials): Promise<StoredCredentials> {
  const skewMs = 60_000;
  if (Date.now() < creds.expiresAt - skewMs) {
    return creds;
  }
  const client = createClient(creds.supabaseUrl, creds.supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.auth.refreshSession({ refresh_token: creds.refreshToken });
  if (error || !data.session) {
    throw new Error("Session expired. Run: npx @ainiconva/mcp login");
  }
  const next: StoredCredentials = {
    ...creds,
    accessToken: data.session.access_token,
    refreshToken: data.session.refresh_token,
    expiresAt: data.session.expires_at ? data.session.expires_at * 1000 : Date.now() + 3_600_000,
  };
  await saveCredentials(next);
  return next;
}

export async function resolveAuthFromEnvOrDisk(): Promise<{ token: string; apiUrl: string }> {
  const envToken = process.env.AINICONVA_TOKEN?.trim();
  const envApi = process.env.AINICONVA_URL?.trim();
  if (envToken && envApi) {
    return { token: envToken, apiUrl: envApi };
  }

  let creds = await loadCredentials();
  if (!creds) {
    console.error("Not signed in. Run: npx @ainiconva/mcp login");
    console.error("Or set AINICONVA_TOKEN and AINICONVA_URL for CI/scripts.");
    process.exit(1);
  }
  creds = await refreshCredentialsIfNeeded(creds);
  return { token: creds.accessToken, apiUrl: creds.apiUrl };
}

export async function runLogin(argv: string[]) {
  let appUrl = process.env.AINICONVA_APP_URL?.trim() || "";
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--app-url" && argv[i + 1]) {
      appUrl = argv[++i].replace(/\/$/, "");
    }
  }
  if (!appUrl) {
    console.error("Pass your Ainiconva app URL:");
    console.error("  npx @ainiconva/mcp login --app-url https://YOUR_APP.workers.dev");
    console.error("Or set AINICONVA_APP_URL.");
    process.exit(1);
  }

  const runtime = await fetchRuntimeConfig(appUrl);
  const state = crypto.randomUUID();

  await new Promise<void>((resolve, reject) => {
    const server = createServer(async (req: IncomingMessage, res: ServerResponse) => {
      try {
        const url = new URL(req.url ?? "/", "http://127.0.0.1");
        if (url.pathname !== "/callback" || req.method !== "POST") {
          res.writeHead(404);
          res.end("Not found");
          return;
        }

        const body = JSON.parse(await readBody(req)) as {
          state?: string;
          access_token?: string;
          refresh_token?: string;
          expires_at?: number;
        };

        if (body.state !== state) {
          res.writeHead(400, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: "Invalid state" }));
          reject(new Error("Invalid OAuth state"));
          server.close();
          return;
        }

        if (!body.access_token || !body.refresh_token) {
          res.writeHead(400, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: "Missing tokens" }));
          reject(new Error("Missing tokens"));
          server.close();
          return;
        }

        await saveCredentials({
          appUrl,
          apiUrl: runtime.VITE_MCP_API_URL,
          supabaseUrl: runtime.VITE_SUPABASE_URL,
          supabaseAnonKey: runtime.VITE_SUPABASE_PUBLISHABLE_KEY,
          accessToken: body.access_token,
          refreshToken: body.refresh_token,
          expiresAt: body.expires_at ? body.expires_at * 1000 : Date.now() + 3_600_000,
        });

        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: true }));
        server.close();
        resolve();
      } catch (err) {
        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: err instanceof Error ? err.message : "Error" }));
        reject(err);
        server.close();
      }
    });

    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      if (!addr || typeof addr === "string") {
        reject(new Error("Could not bind localhost"));
        return;
      }
      const port = addr.port;
      const loginUrl = `${appUrl}/connect/cli?port=${port}&state=${encodeURIComponent(state)}`;
      console.error(`Opening browser to sign in…\n${loginUrl}`);
      openBrowser(loginUrl);
    });

    server.on("error", reject);
    setTimeout(() => {
      server.close();
      reject(new Error("Login timed out after 5 minutes"));
    }, 300_000);
  });

  console.error("Signed in. Credentials saved.");
  console.error("MCP config: npx -y @ainiconva/mcp");
}
