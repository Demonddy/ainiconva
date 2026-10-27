import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { fetchRuntimeConfig, storePat } from "./account.js";
import { flagValue, resolveAppUrl } from "./config.js";
import { openBrowser } from "./oauth-proxy.js";

const PAT_RE = /^ain_live_[0-9a-f]{64}$/;
const MAX_BODY_BYTES = 4096;
const LOGIN_TIMEOUT_MS = 5 * 60 * 1000;

function pickPort() {
  return 8400 + Math.floor(Math.random() * 80);
}

function htmlPage(title: string, body: string) {
  return `<!doctype html><html><head><meta charset="utf-8"/><title>${title}</title>
<style>body{font-family:system-ui,sans-serif;background:#070b18;color:#f4f6ff;display:grid;min-height:100vh;place-items:center;margin:0}
main{max-width:28rem;padding:1.5rem;border:1px solid rgba(255,255,255,.2);border-radius:1.25rem;background:rgba(255,255,255,.08)}</style>
</head><body><main><h1>${title}</h1><p>${body}</p></main></body></html>`;
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error("body too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function sameSecret(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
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
    if (!PAT_RE.test(tokenFlag)) throw new Error("--token must be an ain_live_… personal access token");
    await storePat({ appUrl, mcpApiUrl, pat: tokenFlag });
    console.log("Signed in with a personal access token.");
    console.log(`API: ${mcpApiUrl}`);
    return;
  }

  const state = randomBytes(16).toString("hex");
  const port = pickPort();
  const appOrigin = new URL(appUrl).origin;

  // The web app mints a revocable personal access token and POSTs it here after the user
  // approves, so no browser session tokens are shared with (or rotated by) the CLI.
  const pat = await new Promise<string>((resolve, reject) => {
    const fail = (res: ServerResponse, status: number) => {
      res.writeHead(status, { "Content-Type": "text/html; charset=utf-8" });
      res.end(htmlPage("Ainiconva", "Login failed. Close this tab and run the command again."));
    };

    const server = createServer((req, res) => {
      const url = new URL(req.url ?? "/", `http://127.0.0.1:${port}`);
      if (req.method !== "POST" || url.pathname !== "/callback") {
        res.writeHead(404);
        res.end();
        return;
      }
      // Only the Ainiconva app may deliver the token.
      if (req.headers.origin !== appOrigin) {
        fail(res, 403);
        return;
      }

      readBody(req)
        .then((raw) => {
          const form = new URLSearchParams(raw);
          const gotState = form.get("state") ?? "";
          const token = form.get("token") ?? "";
          if (!sameSecret(gotState, state) || !PAT_RE.test(token)) {
            fail(res, 400);
            return;
          }
          res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
          res.end(htmlPage("Ainiconva", "Signed in. You can close this tab and return to the terminal."));
          clearTimeout(timer);
          server.close();
          resolve(token);
        })
        .catch(() => fail(res, 400));
    });

    const timer = setTimeout(() => {
      server.close();
      reject(new Error("Login timed out. Run the command again."));
    }, LOGIN_TIMEOUT_MS);

    server.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    server.listen(port, "127.0.0.1", () => {
      const loginUrl = `${appOrigin}/connect/cli?port=${port}&st=${state}&v=2`;
      console.error("Opening browser to sign in to your Ainiconva cloud account…");
      console.error(loginUrl);
      openBrowser(loginUrl);
    });
  });

  await storePat({ appUrl, mcpApiUrl, pat });
  console.log("Signed in. A personal access token for this computer was saved (revoke it anytime in Connect settings).");
  console.log("Try: npx ainiconva list");
}
