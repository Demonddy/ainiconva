/** Redirects Cursor and other MCP clients register for static OAuth. */
export const MCP_OAUTH_REDIRECT_URIS = [
  "https://www.cursor.com/agents/mcp/oauth/callback",
  "http://localhost:8787/callback",
  "http://127.0.0.1:8787/callback",
  "http://localhost:3334/oauth/callback",
  "http://127.0.0.1:3334/oauth/callback",
] as const;

export type RegisteredMcpOAuthClient = {
  clientId: string;
  clientSecret: string;
};

export async function registerMcpOAuthClient(origin: string): Promise<RegisteredMcpOAuthClient> {
  const response = await fetch(`${origin.replace(/\/$/, "")}/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      client_name: "Ainiconva MCP",
      redirect_uris: [...MCP_OAUTH_REDIRECT_URIS],
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "client_secret_basic",
    }),
  });
  const data = (await response.json().catch(() => ({}))) as {
    client_id?: string;
    client_secret?: string;
    error?: string;
    error_description?: string;
  };
  if (!response.ok || !data.client_id || !data.client_secret) {
    throw new Error(data.error_description || data.error || "Could not create OAuth credentials.");
  }
  return { clientId: data.client_id, clientSecret: data.client_secret };
}
