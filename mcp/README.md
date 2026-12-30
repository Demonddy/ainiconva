# ainiconva

Official **terminal CLI** for your Ainiconva cloud account (also an MCP bridge for AI clients).

## Terminal (signed-in users)

```bash
npx ainiconva login --app-url https://ainiconva.com
npx ainiconva whoami
npx ainiconva list
npx ainiconva push "Session title"
npx ainiconva pull "Session title"
npx ainiconva get <uuid>
npx ainiconva search auth
npx ainiconva create "New chat"
npx ainiconva merge "Part 1" "Part 2"
npx ainiconva keep <uuid>
npx ainiconva delete <uuid> --yes
npx ainiconva logout
```

`push` saves a chat without asking Cursor/Claude (useful when you are out of client tokens). In a project folder it defaults to the latest Cursor chat. Or pass `--file session.md` / `session.json` / pipe Markdown or JSON.

`npx ainiconva convert notes.pdf` turns a local PDF, Office file, HTML, image, or zip into Markdown via [Microsoft MarkItDown](https://github.com/microsoft/markitdown) (`pip install -r mcp/python/requirements.txt`). Remote URLs are rejected.

`npx ainiconva push "Title" --attach poster.png` stores the chat and the file together. `npx ainiconva attach <id> --file notes.pdf` adds files to an existing session.

`login` opens the browser. Sign in, then the CLI stores tokens in your user config (`~/.config/ainiconva` or `%APPDATA%\ainiconva`) — not in git.

CI / scripts:

```bash
npx ainiconva login --token ain_live_… --app-url https://ainiconva.com
```

## Fastest for AI clients (recommended)

Add this URL in Cursor, Claude Code, VS Code, Antigravity, Lovable, or Replit — **no npm install**:

```text
https://ainiconva.com/mcp
```

Sign in when the client prompts (OAuth PKCE, same pattern as `wrangler login`).

## Stdio clients (Claude Desktop, Cline)

```json
{
  "mcpServers": {
    "ainiconva": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "https://ainiconva.com/mcp"]
    }
  }
}
```

Or this package (wraps `mcp-remote`):

```bash
npx ainiconva login --mcp --app-url https://ainiconva.com
```

```json
{
  "mcpServers": {
    "ainiconva": {
      "command": "npx",
      "args": ["-y", "ainiconva"],
      "env": { "AINICONVA_APP_URL": "https://ainiconva.com" }
    }
  }
}
```

OAuth tokens for MCP stdio are stored by `mcp-remote` in `~/.mcp-auth/`.

## CI / scripts (legacy PAT for MCP stdio)

```bash
export AINICONVA_TOKEN=ain_live_...
export AINICONVA_URL=https://YOUR_PROJECT.supabase.co/functions/v1/mcp-api
npx ainiconva
```

## Publish (maintainers)

```bash
cd mcp && npm run build && npm publish --access public
```
