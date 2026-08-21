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

function remoteUrlSnippet(remoteUrl: string) {
  return JSON.stringify({ mcpServers: { ainiconva: { url: remoteUrl } } }, null, 2);
}

function remoteHttpSnippet(remoteUrl: string) {
  return JSON.stringify(
    { mcpServers: { ainiconva: { type: "http", url: remoteUrl } } },
    null,
    2,
  );
}

/** Stdio clients: mcp-remote uses the same OAuth PKCE flow as Cursor remote MCP. */
function mcpRemoteBridgeSnippet(remoteUrl: string) {
  return JSON.stringify(
    {
      mcpServers: {
        ainiconva: {
          command: "npx",
          args: ["-y", "mcp-remote", remoteUrl],
        },
      },
    },
    null,
    2,
  );
}

function ainiconvaMcpSnippet(origin: string) {
  return JSON.stringify(
    {
      mcpServers: {
        ainiconva: {
          command: "npx",
          args: ["-y", "@ainiconva/mcp"],
          env: { AINICONVA_APP_URL: origin },
        },
      },
    },
    null,
    2,
  );
}

export function buildMcpClientConfigs(remoteUrl: string, _origin: string): McpClientInfo[] {
  return [
    {
      id: "cursor",
      name: "Cursor",
      configPath: "Settings → MCP or .cursor/mcp.json",
      snippet: remoteUrlSnippet(remoteUrl),
      note: "Fastest: paste snippet → restart MCP → sign in when prompted.",
    },
    {
      id: "vscode",
      name: "VS Code + Copilot",
      configPath: ".vscode/mcp.json",
      snippet: remoteUrlSnippet(remoteUrl),
    },
    {
      id: "claudeCode",
      name: "Claude Code",
      configPath: "Terminal",
      snippet: `# One command — then sign in when /mcp prompts\nclaude mcp add --transport http ainiconva ${remoteUrl}`,
      cliCommand: `claude mcp add --transport http ainiconva ${remoteUrl}`,
      note: "Then run: claude mcp login ainiconva",
    },
    {
      id: "antigravity",
      name: "Google Antigravity",
      configPath: "~/.gemini/antigravity/mcp_config.json",
      snippet: JSON.stringify({ mcpServers: { ainiconva: { serverUrl: remoteUrl } } }, null, 2),
      note: "Agent panel → MCP Servers → View raw config → Refresh.",
    },
    {
      id: "lovable",
      name: "Lovable",
      configPath: "lovable.dev → Integrations → Custom MCP",
      snippet: `Name: Ainiconva\nURL: ${remoteUrl}\n(OAuth when connecting)`,
      note: "Add custom MCP server; sign in in browser on first use.",
    },
    {
      id: "replit",
      name: "Replit Agent",
      configPath: "replit.com/integrations",
      snippet: `# One-click:\n${replitInstallUrl(remoteUrl)}\n\n# Or custom MCP URL:\n${remoteUrl}`,
      replitInstallUrl: replitInstallUrl(remoteUrl),
    },
    {
      id: "windsurf",
      name: "Windsurf",
      configPath: "~/.codeium/windsurf/mcp_config.json",
      snippet: JSON.stringify({ mcpServers: { ainiconva: { serverUrl: remoteUrl } } }, null, 2),
    },
    {
      id: "claudeDesktop",
      name: "Claude Desktop",
      configPath: "claude_desktop_config.json",
      snippet: remoteHttpSnippet(remoteUrl),
      note: "If http type fails, use mcp-remote bridge snippet below.",
    },
    {
      id: "cline",
      name: "Cline",
      configPath: "Cline MCP settings",
      snippet: mcpRemoteBridgeSnippet(remoteUrl),
    },
  ];
}

/** Stdio-only fallback using @ainiconva/mcp (wraps mcp-remote + OAuth). */
export function stdioClientSnippet(origin: string, remoteUrl: string) {
  return {
    ainiconvaMcp: ainiconvaMcpSnippet(origin),
    mcpRemote: mcpRemoteBridgeSnippet(remoteUrl),
    loginCmd: `npx @ainiconva/mcp login --app-url ${origin}`,
  };
}
