# Ainiconva MCP — setup for any user, any computer

Ainiconva offers **remote MCP with login** (recommended). Add one URL in your AI client, sign in when prompted — no repo clone, no manual tokens.

**Terminal:** `npx ainiconva login`, then `list` / `pull` / `push` / `create` / `merge` / `delete` / `convert`. `push` saves the current Cursor chat (or a Markdown/JSON file) without spending client AI tokens. `convert` turns a local PDF/Office/HTML file into Markdown via Microsoft MarkItDown. See `mcp/README.md`.

**One agent skill** (create, push, pull, get, merge, keep, delete, files):

```bash
npx skills add Demonddy/ainiconva --skill ainiconva
```

**Operator deploy guide:** [MCP_REMOTE_DEPLOY.md](MCP_REMOTE_DEPLOY.md)

## Recommended: remote MCP + login

1. **An Ainiconva account** on the deployed app.
2. In the app, open **Connect** (Settings).
3. Copy the snippet for your client (Cursor, VS Code, Claude Code, Google Antigravity, Lovable, Replit, Claude Desktop, etc.).
4. Choose **Remote URL + login** (recommended) or **NPM package + login** in Connect.
5. Paste into MCP settings and **restart** the client if needed.
6. On first connect: approve access → **sign in** to Ainiconva in the browser → done.

### NPM package (Phase A — stdio clients)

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

See `mcp/README.md` and `.cursor/mcp.npm.json.example`.

Your MCP URL is:

```text
https://ainiconva.com/mcp
```

That URL is for the AI client, not a login page. Opening it in a browser used to show a blank 401; humans are now sent to `/connect`. OAuth starts when the client connects, then the browser opens `/authorize` → sign-in.

Example Cursor config:

```json
{
  "mcpServers": {
    "ainiconva": {
      "url": "https://ainiconva.com/mcp"
    }
  }
}
```

Claude Desktop (stdio-only) — use the bridge:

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

## Tools your users get

| Tool | Purpose |
| --- | --- |
| `list_sessions` | List cloud sessions |
| `search_sessions` | Search by title/content |
| `get_session` | Full session as Markdown (`## User` / `## Assistant`) |
| `pull_session` | Pull the session into this chat as Markdown; photos as images, voice as audio; HTML, PDF, and ZIP as text with scripts and executables removed |
| `push_session` | Save Markdown chat and `files` (local paths). Remote MCP may return `attach_cli` |
| `request_session_upload` | Get a 10-minute `ainiconva.com` upload URL; then `curl -T` the file (never `supabase.co`) |
| `complete_session_upload` | Verify size + sha256 and attach the uploaded file to the session |
| `list_session_files` | List files on a session |
| `attach_session_file` | Tiny files only (inline base64, under ~48 KB) |
| `add_to_context` | Load session into **this** chat |
| `merge_sessions` | Merge two sessions |
| `keep_session` | Star/keep a session |
| `create_session` | Create an empty named session |
| `delete_session` | Permanently delete a session |

**Prompt:** `continue_session` · **Resource:** `ainiconva://session/{uuid}`

## AI clients that integrate remote MCP

| Client | Config |
| --- | --- |
| **Cursor** | `"url": "https://…/mcp"` in `.cursor/mcp.json` |
| **VS Code + Copilot** | `.vscode/mcp.json` |
| **Claude Code** | `claude mcp add --transport http ainiconva https://…/mcp` |
| **Google Antigravity** | `serverUrl` in `~/.gemini/antigravity/mcp_config.json` |
| **Lovable** | Integrations → Custom MCP → paste URL |
| **Replit Agent** | Integrations → Custom MCP or one-click install link from Connect |
| **Windsurf** | `serverUrl` in MCP config |
| **Claude Desktop** | `type: http` URL or `npx mcp-remote https://…/mcp` |
| **Cline / Continue** | MCP settings with URL or `mcp-remote` |

ChatGPT and Claude.ai connectors use the same remote URL when registered as a connector.

## Legacy: local stdio + personal access token

For development or CI only:

1. Clone repo, `npm install`.
2. Create a PAT in Connect → Advanced.
3. Copy `.cursor/mcp.json.example` → `.cursor/mcp.json`.

See `.cursor/mcp.json.example` for the local `npm run mcp` form.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| Client asks to sign in repeatedly | Complete flow in the same browser; check cookies |
| Tools missing | Restart MCP in client after deploy updates |
| Claude Desktop errors | Use `mcp-remote` snippet, not raw URL |
| Unauthorized on tools | Sign out and reconnect MCP |

## Security

- Remote MCP uses **OAuth 2.1** (PKCE, dynamic client registration).
- Session data stays tied to your Ainiconva account via Supabase Auth.
- PATs under **Advanced** are optional; revoke unused tokens in Connect.
