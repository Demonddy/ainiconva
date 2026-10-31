/** Remote MCP endpoint helpers for Connect / Settings. */

export function mcpRemoteUrl(): string {
  if (typeof window !== "undefined") {
    const runtime = window.__AINICONVA_ENV__?.VITE_MCP_REMOTE_URL;
    if (runtime) return runtime;
    return `${window.location.origin}/mcp`;
  }
  return "";
}

export function appOrigin(): string {
  if (typeof window !== "undefined") {
    return window.location.origin;
  }
  return "";
}

export function replitInstallUrl(remoteUrl: string): string {
  const payload = {
    displayName: "Ainiconva",
    baseUrl: remoteUrl,
  };
  const json = JSON.stringify(payload);
  const encoded = btoa(unescape(encodeURIComponent(json)));
  return `https://replit.com/integrations?mcp=${encodeURIComponent(encoded)}`;
}

export type McpClientId =
  | "cursor"
  | "vscode"
  | "windsurf"
  | "claudeDesktop"
  | "cline"
  | "claudeCode"
  | "antigravity"
  | "lovable"
  | "replit";

export type McpClientInfo = {
  id: McpClientId;
  name: string;
  configPath: string;
  snippet: string;
  cliCommand?: string;
  replitInstallUrl?: string;
  note?: string;
};

/** Optional static OAuth for clients that skip dynamic registration. */
export type McpOAuthCreds = {
  clientId?: string;
  clientSecret?: string;
};

export function mcpAuthBlock(creds?: McpOAuthCreds): { CLIENT_ID: string; CLIENT_SECRET?: string } | undefined {
  const clientId = creds?.clientId?.trim();
  if (!clientId) return undefined;
  const clientSecret = creds?.clientSecret?.trim();
  return clientSecret ? { CLIENT_ID: clientId, CLIENT_SECRET: clientSecret } : { CLIENT_ID: clientId };
}

function withAuth<T extends Record<string, unknown>>(entry: T, creds?: McpOAuthCreds): T & { auth?: ReturnType<typeof mcpAuthBlock> } {
  const auth = mcpAuthBlock(creds);
  return auth ? { ...entry, auth } : entry;
}

function remoteUrlSnippet(remoteUrl: string, creds?: McpOAuthCreds) {
  return JSON.stringify({ mcpServers: { ainiconva: withAuth({ url: remoteUrl }, creds) } }, null, 2);
}

function remoteHttpSnippet(remoteUrl: string, creds?: McpOAuthCreds) {
  return JSON.stringify(
    { mcpServers: { ainiconva: withAuth({ type: "http", url: remoteUrl }, creds) } },
    null,
    2,
  );
}

/** Stdio clients: mcp-remote uses the same OAuth PKCE flow as Cursor remote MCP. */
function mcpRemoteBridgeSnippet(remoteUrl: string, creds?: McpOAuthCreds) {
  const auth = mcpAuthBlock(creds);
  const args = ["-y", "mcp-remote", remoteUrl];
  if (auth) {
    args.push(
      "--static-oauth-client-info",
      JSON.stringify({
        client_id: auth.CLIENT_ID,
        ...(auth.CLIENT_SECRET ? { client_secret: auth.CLIENT_SECRET } : {}),
      }),
    );
  }
  return JSON.stringify({ mcpServers: { ainiconva: { command: "npx", args } } }, null, 2);
}

function ainiconvaMcpSnippet(origin: string) {
  return JSON.stringify(
    {
      mcpServers: {
        ainiconva: {
          command: "npx",
          args: ["-y", "ainiconva"],
          env: { AINICONVA_APP_URL: origin },
        },
      },
    },
    null,
    2,
  );
}

export function buildMcpClientConfigs(remoteUrl: string, _origin: string, creds?: McpOAuthCreds): McpClientInfo[] {
  const auth = mcpAuthBlock(creds);
  const lovableAuth = auth
    ? `\nOAuth Client ID: ${auth.CLIENT_ID}${auth.CLIENT_SECRET ? `\nOAuth Client Secret: ${auth.CLIENT_SECRET}` : ""}`
    : "\n(OAuth when connecting)";
  return [
    {
      id: "cursor",
      name: "Cursor",
      configPath: "Settings → MCP or .cursor/mcp.json",
      snippet: remoteUrlSnippet(remoteUrl, creds),
      note: "Fastest: paste snippet → restart MCP → sign in when prompted.",
    },
    {
      id: "vscode",
      name: "VS Code + Copilot",
      configPath: ".vscode/mcp.json",
      snippet: remoteUrlSnippet(remoteUrl, creds),
    },
    {
      id: "claudeCode",
      name: "Claude Code",
      configPath: "Terminal",
      snippet: auth
        ? `# Add the server, then put the auth block in Claude’s MCP config\nclaude mcp add --transport http ainiconva ${remoteUrl}\n\n${remoteUrlSnippet(remoteUrl, creds)}`
        : `# One command — then sign in when /mcp prompts\nclaude mcp add --transport http ainiconva ${remoteUrl}`,
      cliCommand: `claude mcp add --transport http ainiconva ${remoteUrl}`,
      note: "Then run: claude mcp login ainiconva",
    },
    {
      id: "antigravity",
      name: "Google Antigravity",
      configPath: "~/.gemini/antigravity/mcp_config.json",
      snippet: JSON.stringify({ mcpServers: { ainiconva: withAuth({ serverUrl: remoteUrl }, creds) } }, null, 2),
      note: "Agent panel → MCP Servers → View raw config → Refresh.",
    },
    {
      id: "lovable",
      name: "Lovable",
      configPath: "lovable.dev → Integrations → Custom MCP",
      snippet: `Name: Ainiconva\nURL: ${remoteUrl}${lovableAuth}`,
      note: "Add custom MCP server; sign in in browser on first use.",
    },
    {
      id: "replit",
      name: "Replit Agent",
      configPath: "replit.com/integrations",
      snippet: `# One-click:\n${replitInstallUrl(remoteUrl)}\n\n# Or custom MCP URL:\n${remoteUrl}${lovableAuth}`,
      replitInstallUrl: replitInstallUrl(remoteUrl),
    },
    {
      id: "windsurf",
      name: "Windsurf",
      configPath: "~/.codeium/windsurf/mcp_config.json",
      snippet: JSON.stringify({ mcpServers: { ainiconva: withAuth({ serverUrl: remoteUrl }, creds) } }, null, 2),
    },
    {
      id: "claudeDesktop",
      name: "Claude Desktop",
      configPath: "claude_desktop_config.json",
      snippet: remoteHttpSnippet(remoteUrl, creds),
      note: "If http type fails, use mcp-remote bridge snippet below.",
    },
    {
      id: "cline",
      name: "Cline",
      configPath: "Cline MCP settings",
      snippet: mcpRemoteBridgeSnippet(remoteUrl, creds),
    },
  ];
}

/** Stdio-only fallback using ainiconva (wraps mcp-remote + OAuth). */
export function stdioClientSnippet(origin: string, remoteUrl: string, creds?: McpOAuthCreds) {
  return {
    ainiconvaMcp: ainiconvaMcpSnippet(origin),
    mcpRemote: mcpRemoteBridgeSnippet(remoteUrl, creds),
    loginCmd: `npx ainiconva login --app-url ${origin}`,
  };
}
