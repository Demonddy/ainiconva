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

export type McpConnectMode = "remote" | "npm";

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
  remoteSnippet: string;
  npmSnippet: string;
  cliCommand?: string;
  replitInstallUrl?: string;
  note?: string;
};

function remoteHttpSnippet(remoteUrl: string) {
  return JSON.stringify(
    {
      mcpServers: {
        ainiconva: {
          type: "http",
          url: remoteUrl,
        },
      },
    },
    null,
    2,
  );
}

function remoteUrlSnippet(remoteUrl: string) {
  return JSON.stringify({ mcpServers: { ainiconva: { url: remoteUrl } } }, null, 2);
}

function bridgeSnippet(remoteUrl: string) {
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

function npmLoginSnippet(appOrigin: string) {
  return JSON.stringify(
    {
      mcpServers: {
        ainiconva: {
          command: "npx",
          args: ["-y", "@ainiconva/mcp"],
          env: {
            AINICONVA_APP_URL: appOrigin,
          },
        },
      },
    },
    null,
    2,
  );
}

export function buildMcpClientConfigs(remoteUrl: string, origin: string): McpClientInfo[] {
  const loginCmd = `npx @ainiconva/mcp login --app-url ${origin}`;

  return [
    {
      id: "cursor",
      name: "Cursor",
      configPath: ".cursor/mcp.json or Settings → MCP",
      remoteSnippet: remoteUrlSnippet(remoteUrl),
      npmSnippet: npmLoginSnippet(origin),
      cliCommand: loginCmd,
      note: "Remote: sign in when prompted. NPM: run login once, then use npx @ainiconva/mcp.",
    },
    {
      id: "vscode",
      name: "VS Code + Copilot",
      configPath: ".vscode/mcp.json",
      remoteSnippet: remoteUrlSnippet(remoteUrl),
      npmSnippet: npmLoginSnippet(origin),
    },
    {
      id: "claudeCode",
      name: "Claude Code",
      configPath: "Terminal / project MCP config",
      remoteSnippet: `# Remote (recommended)\nclaude mcp add --transport http ainiconva ${remoteUrl}\nclaude mcp login ainiconva`,
      npmSnippet: npmLoginSnippet(origin),
      cliCommand: `claude mcp add --transport stdio ainiconva -- npx -y @ainiconva/mcp`,
      note: "Remote uses OAuth via /mcp. NPM stdio: run ainiconva login first.",
    },
    {
      id: "antigravity",
      name: "Google Antigravity",
      configPath: "~/.gemini/antigravity/mcp_config.json",
      remoteSnippet: JSON.stringify(
        { mcpServers: { ainiconva: { serverUrl: remoteUrl } } },
        null,
        2,
      ),
      npmSnippet: JSON.stringify(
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
      ),
      note: "Agent panel → MCP Servers → Manage → View raw config. Refresh after save.",
    },
    {
      id: "lovable",
      name: "Lovable",
      configPath: "lovable.dev → Integrations → Custom MCP",
      remoteSnippet: `# Custom MCP server\nName: Ainiconva\nURL: ${remoteUrl}\n# OAuth — sign in when Lovable connects`,
      npmSnippet: `# Lovable connects to remote MCP URLs.\n# Use Remote snippet. Run login is not used inside Lovable.`,
      note: "Add as custom MCP in Lovable Integrations. OAuth runs in the browser.",
    },
    {
      id: "replit",
      name: "Replit Agent",
      configPath: "replit.com/integrations → Custom MCP",
      remoteSnippet: `# One-click install link (opens Replit Integrations):\n${replitInstallUrl(remoteUrl)}`,
      npmSnippet: `# Replit Agent uses remote MCP only.\nURL: ${remoteUrl}`,
      replitInstallUrl: replitInstallUrl(remoteUrl),
      note: "Or Integrations → Add custom MCP → paste URL. OAuth when prompted.",
    },
    {
      id: "windsurf",
      name: "Windsurf",
      configPath: "~/.codeium/windsurf/mcp_config.json",
      remoteSnippet: JSON.stringify({ mcpServers: { ainiconva: { serverUrl: remoteUrl } } }, null, 2),
      npmSnippet: npmLoginSnippet(origin),
    },
    {
      id: "claudeDesktop",
      name: "Claude Desktop",
      configPath: "claude_desktop_config.json",
      remoteSnippet: remoteHttpSnippet(remoteUrl),
      npmSnippet: bridgeSnippet(remoteUrl),
      note: "Prefer type:http URL if your build supports it; otherwise mcp-remote.",
    },
    {
      id: "cline",
      name: "Cline",
      configPath: "Cline MCP settings",
      remoteSnippet: bridgeSnippet(remoteUrl),
      npmSnippet: npmLoginSnippet(origin),
    },
  ];
}

export function snippetForClient(client: McpClientInfo, mode: McpConnectMode): string {
  return mode === "remote" ? client.remoteSnippet : client.npmSnippet;
}
