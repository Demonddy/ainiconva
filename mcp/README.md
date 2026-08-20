# @ainiconva/mcp

Official Ainiconva MCP server for Cursor, Claude Code, Antigravity, and other stdio MCP clients.

## Quick start

```bash
# One-time sign-in (opens browser)
npx @ainiconva/mcp login --app-url https://YOUR_AINICONVA_APP.workers.dev

# Add to MCP client config:
```

```json
{
  "mcpServers": {
    "ainiconva": {
      "command": "npx",
      "args": ["-y", "@ainiconva/mcp"],
      "env": {
        "AINICONVA_APP_URL": "https://YOUR_AINICONVA_APP.workers.dev"
      }
    }
  }
}
```

No repo clone. Credentials are stored in `~/.config/ainiconva/credentials.json` (or `%APPDATA%\ainiconva` on Windows).

## Remote MCP (no npm)

If your client supports HTTP MCP + OAuth, use the remote URL instead:

```text
https://YOUR_AINICONVA_APP/mcp
```

See [docs/MCP_SETUP.md](../docs/MCP_SETUP.md) in the main repo.

## CI / scripts

```bash
export AINICONVA_TOKEN=ain_live_...
export AINICONVA_URL=https://YOUR_PROJECT.supabase.co/functions/v1/mcp-api
npx @ainiconva/mcp
```

## Publish (maintainers)

```bash
cd mcp
npm run build
npm publish --access public
```
