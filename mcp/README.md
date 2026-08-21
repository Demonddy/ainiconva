# @ainiconva/mcp

Official Ainiconva MCP bridge for **any** AI client.

## Fastest (recommended)

Add this URL in Cursor, Claude Code, VS Code, Antigravity, Lovable, or Replit — **no npm install**:

```text
https://YOUR_AINICONVA_APP/mcp
```

Sign in when the client prompts (OAuth PKCE, same pattern as `wrangler login`).

## Stdio clients (Claude Desktop, Cline)

```json
{
  "mcpServers": {
    "ainiconva": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "https://YOUR_AINICONVA_APP/mcp"]
    }
  }
}
```

Or use this package (wraps `mcp-remote`):

```bash
npx @ainiconva/mcp login --app-url https://YOUR_AINICONVA_APP
```

```json
{
  "mcpServers": {
    "ainiconva": {
      "command": "npx",
      "args": ["-y", "@ainiconva/mcp"],
      "env": { "AINICONVA_APP_URL": "https://YOUR_AINICONVA_APP" }
    }
  }
}
```

OAuth tokens are stored by `mcp-remote` in `~/.mcp-auth/`.

## CI / scripts (legacy PAT)

```bash
export AINICONVA_TOKEN=ain_live_...
export AINICONVA_URL=https://YOUR_PROJECT.supabase.co/functions/v1/mcp-api
npx @ainiconva/mcp
```

## Publish (maintainers)

```bash
cd mcp && npm run build && npm publish --access public
```
