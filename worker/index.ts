import OAuthProvider from "@cloudflare/workers-oauth-provider";
import { AiniconvaMCP } from "./mcp/server.ts";
import { authHandler } from "./mcp/auth-handler.ts";
import { mcpTokenExchange } from "./mcp/mcp-token.ts";

const oauthProvider = new OAuthProvider({
  apiHandler: AiniconvaMCP.serve("/mcp"),
  apiRoute: "/mcp",
  authorizeEndpoint: "/authorize",
  clientRegistrationEndpoint: "/register",
  defaultHandler: authHandler,
  tokenEndpoint: "/token",
  tokenExchangeCallback: mcpTokenExchange,
});

const OAUTH_PREFIXES = ["/mcp", "/authorize", "/token", "/register", "/oauth/", "/.well-known/"];

/** Legal / support subdomains → SPA path (client SubdomainLegalGate also handles `/`). */
const LEGAL_HOST_PATH: Record<string, string> = {
  "terms.ainiconva.com": "/terms",
  "privacy.ainiconva.com": "/privacy",
  "cookies.ainiconva.com": "/cookies",
  "support.ainiconva.com": "/support",
  "legal.ainiconva.com": "/terms",
};

function isOAuthRoute(pathname: string) {
  return OAUTH_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(prefix));
}

function hostOf(request: Request): string {
  return (request.headers.get("Host") ?? new URL(request.url).hostname).toLowerCase().split(":")[0] ?? "";
}

export { AiniconvaMCP };

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const host = hostOf(request);

    // Apex/www MCP should stay on the primary app host; legal hosts are documents only.
    const legalPath = LEGAL_HOST_PATH[host];
    if (legalPath && (url.pathname === "/" || url.pathname === "")) {
      const rewritten = new URL(url);
      rewritten.pathname = legalPath;
      return env.ASSETS.fetch(new Request(rewritten.toString(), request));
    }

    if (isOAuthRoute(url.pathname)) {
      // Keep OAuth on the main app host when possible.
      if (legalPath) {
        return Response.redirect(`https://ainiconva.com${url.pathname}${url.search}`, 302);
      }
      return oauthProvider.fetch(request, env, ctx);
    }

    if (url.pathname === "/runtime-config.json") {
      const appOrigin = LEGAL_HOST_PATH[host]
        ? "https://ainiconva.com"
        : host.endsWith("ainiconva.com")
          ? `https://${host === "www.ainiconva.com" ? "ainiconva.com" : host}`
          : url.origin;
      return Response.json(
        {
          VITE_SUPABASE_URL: env.VITE_SUPABASE_URL ?? "",
          VITE_SUPABASE_PUBLISHABLE_KEY: env.VITE_SUPABASE_PUBLISHABLE_KEY ?? "",
          VITE_MCP_API_URL: env.VITE_MCP_API_URL ?? "",
          VITE_MCP_REMOTE_URL: `${appOrigin.replace(/\/$/, "")}/mcp`,
        },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
