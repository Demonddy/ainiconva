import { GrantType, OAuthError, type TokenExchangeCallbackOptions, type TokenExchangeCallbackResult } from "@cloudflare/workers-oauth-provider";
import type { SupabaseClient } from "@supabase/supabase-js";
import { OAuthError as HandlerError } from "./oauth-utils.ts";
import type { McpAuthProps } from "./server.ts";

const PAT_RE = /^ain_live_[0-9a-f]{64}$/;

export function isPersonalAccessToken(token: string | undefined): boolean {
  return typeof token === "string" && PAT_RE.test(token);
}

function jwtExp(token: string): number | null {
  try {
    const part = token.split(".")[1];
    if (!part) return null;
    const payload = JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/"))) as { exp?: unknown };
    return typeof payload.exp === "number" ? payload.exp : null;
  } catch {
    return null;
  }
}

/**
 * Mint a dedicated personal access token for an MCP grant so the connection does not
 * depend on (or rotate) the browser's Supabase session. Earlier tokens for the same
 * client are revoked so reconnecting does not pile up live credentials.
 */
export async function mintMcpAccessToken(userClient: SupabaseClient, clientName: string): Promise<string> {
  const name = `MCP · ${clientName.trim() || "client"}`.slice(0, 80);

  const { data: existing, error: listError } = await userClient
    .from("access_tokens")
    .select("id")
    .eq("name", name)
    .is("revoked_at", null);
  if (listError) throw new HandlerError("server_error", "Could not prepare MCP access", 500);
  for (const row of existing ?? []) {
    await userClient.rpc("revoke_access_token", { p_id: (row as { id: string }).id });
  }

  const { data, error } = await userClient.rpc("create_access_token", { p_name: name });
  const token = (data as { token?: string } | null)?.token;
  if (error || !isPersonalAccessToken(token)) {
    throw new HandlerError("server_error", "Could not create MCP access", 500);
  }
  return token!;
}

/**
 * Grants now carry a revocable personal access token. Grants issued earlier carry a
 * short-lived Supabase JWT that cannot be renewed here, so once it lapses the client
 * is told to sign in again instead of silently failing every tool call.
 */
export function mcpTokenExchange(options: TokenExchangeCallbackOptions): TokenExchangeCallbackResult | void {
  if (options.grantType !== GrantType.REFRESH_TOKEN) return;
  const props = options.props as Partial<McpAuthProps> | undefined;
  if (isPersonalAccessToken(props?.accessToken)) return;

  const exp = props?.accessToken ? jwtExp(props.accessToken) : null;
  const remaining = exp ? exp - Math.floor(Date.now() / 1000) - 60 : 0;
  if (remaining < 60) {
    throw new OAuthError("invalid_grant", { description: "Ainiconva session expired. Sign in again." });
  }
  return { accessTokenTTL: remaining };
}
