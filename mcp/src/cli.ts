#!/usr/bin/env node
import { runLogin } from "./login.js";
import { runMcpServer } from "./server.js";

const argv = process.argv.slice(2);
const cmd = argv[0];

if (cmd === "login" || cmd === "--login") {
  await runLogin(argv.slice(1));
} else if (cmd === "help" || cmd === "--help" || cmd === "-h") {
  console.log(`Ainiconva MCP

Usage:
  npx @ainiconva/mcp              Run stdio MCP (uses saved login or env vars)
  npx @ainiconva/mcp login        Sign in via browser (one-time per machine)
  npx @ainiconva/mcp login --app-url https://your-app.workers.dev

Environment (optional, for CI):
  AINICONVA_TOKEN                 Personal access token (ain_live_…)
  AINICONVA_URL                   mcp-api URL
  AINICONVA_APP_URL               App origin for login (default: deployed app)

Remote MCP (no install): add "${process.env.AINICONVA_APP_URL ?? "https://YOUR_APP"}/mcp" in your client and sign in when prompted.
`);
} else {
  await runMcpServer();
}
