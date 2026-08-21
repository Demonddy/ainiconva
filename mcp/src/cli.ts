#!/usr/bin/env node
import { runLocalMcpServer } from "./server.js";
import { openConnectPage, runOAuthLogin, runRemoteMcpProxy } from "./oauth-proxy.js";

const argv = process.argv.slice(2);
const cmd = argv[0];

function hasLocalPat() {
  return Boolean(process.env.AINICONVA_TOKEN?.trim() && process.env.AINICONVA_URL?.trim());
}

if (cmd === "login" || cmd === "--login") {
  await runOAuthLogin(argv.slice(1));
} else if (cmd === "connect" || cmd === "setup") {
  await openConnectPage(argv.slice(1));
} else if (cmd === "help" || cmd === "--help" || cmd === "-h") {
  console.log(`Ainiconva MCP

Fastest (recommended): add remote URL in your AI client — no npm install
  https://YOUR_APP/mcp
  Sign in when the client prompts (OAuth PKCE, same as Cursor / Claude Code).

Commands:
  npx @ainiconva/mcp              Stdio bridge to remote MCP (OAuth via mcp-remote)
  npx @ainiconva/mcp login        Browser OAuth login (PKCE → localhost callback)
  npx @ainiconva/mcp connect      Open Connect settings in the app

Environment:
  AINICONVA_APP_URL               Your deployed app origin (required once)
  AINICONVA_TOKEN + AINICONVA_URL Legacy PAT mode for CI (skips OAuth)

Stdio-only clients (Claude Desktop): use mcp-remote directly:
  npx -y mcp-remote https://YOUR_APP/mcp
`);
} else if (hasLocalPat()) {
  await runLocalMcpServer();
} else {
  await runRemoteMcpProxy(argv);
}
