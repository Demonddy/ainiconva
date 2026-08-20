import OAuthProvider from "@cloudflare/workers-oauth-provider";
import { AiniconvaMCP } from "./mcp/server.ts";
import { authHandler } from "./mcp/auth-handler.ts";

const oauthProvider = new OAuthProvider({
  apiHandler: AiniconvaMCP.serve("/mcp"),
  apiRoute: "/mcp",
  authorizeEndpoint: "/authorize",
  clientRegistrationEndpoint: "/register",
  defaultHandler: authHandler,
  tokenEndpoint: "/token",
});

const OAUTH_PREFIXES = ["/mcp", "/authorize", "/token", "/register", "/oauth/", "/.well-known/"];

function isOAuthRoute(pathname: string) {
  return OAUTH_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(prefix));
}

export { AiniconvaMCP };

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    if (isOAuthRoute(url.pathname)) {
      return oauthProvider.fetch(request, env, ctx);
    }

    if (url.pathname === "/runtime-config.json") {
      return Response.json(
        {
          VITE_SUPABASE_URL: env.VITE_SUPABASE_URL ?? "",
          VITE_SUPABASE_PUBLISHABLE_KEY: env.VITE_SUPABASE_PUBLISHABLE_KEY ?? "",
          VITE_MCP_API_URL: env.VITE_MCP_API_URL ?? "",
          VITE_MCP_REMOTE_URL: `${url.origin}/mcp`,
        },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
