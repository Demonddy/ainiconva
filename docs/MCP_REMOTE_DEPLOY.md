# Remote MCP deployment (Cloudflare Worker)

Ainiconva hosts MCP at **`https://<your-worker>/mcp`** with OAuth login. Users add that URL in Cursor, VS Code, Claude Desktop (`mcp-remote`), etc., and sign in with their Ainiconva account — no repo clone.

## One-time operator setup

### 1. KV namespace

Already created for production. If you need a new namespace:

```bash
npx wrangler kv namespace create OAUTH_KV
npx wrangler kv namespace create OAUTH_KV --preview
```

Put the returned IDs in `wrangler.jsonc` under `kv_namespaces`.

### 2. Worker secrets and variables

**Required before users can connect:** without `COOKIE_ENCRYPTION_KEY`, remote MCP OAuth will fail.

In Cloudflare dashboard (**Workers → ainiconva → Settings → Variables**) or via CLI:

| Name | Type | Value |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Variable | `https://<project>.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Variable | Supabase publishable key |
| `VITE_MCP_API_URL` | Variable | `https://<project>.supabase.co/functions/v1/mcp-api` |
| `COOKIE_ENCRYPTION_KEY` | **Secret** | Random 32+ char string |

```bash
npx wrangler secret put COOKIE_ENCRYPTION_KEY
# paste: openssl rand -base64 32
```

Also set the three `VITE_*` vars if not baked at build time (the Worker serves them via `/runtime-config.json`).

### 3. Deploy

```bash
npm run build
npx wrangler deploy
```

GitHub Actions (`deploy-cloudflare.yml`) runs the same on push to `main`. Ensure Cloudflare account has the secrets above.

### 4. Verify

```bash
curl -sI "https://<your-worker>.workers.dev/mcp"
curl -s "https://<your-worker>.workers.dev/.well-known/oauth-authorization-server"
```

Use [MCP Inspector](https://github.com/modelcontextprotocol/inspector): connect to `https://<your-worker>/mcp` and complete OAuth.

A browser tab on `/mcp` should redirect to `/connect` (the human guide). A raw `curl` without `Accept: text/html` should still get `401` with `WWW-Authenticate`.

## User flow (after deploy)

1. User opens **Connect** in the app → copies snippet for their client.
2. Client connects to `/mcp` → OAuth approval page → redirect to `/connect/mcp`.
3. User signs in (if needed) → Worker issues MCP token → client is connected.

## Architecture

```
AI client ──HTTPS/MCP──► Cloudflare Worker (/mcp, OAuth)
                              │
                              ├── Supabase Auth (login)
                              └── mcp-api Edge Function (sessions)
```

## Troubleshooting

| Issue | Fix |
| --- | --- |
| OAuth “server misconfigured” | Set `COOKIE_ENCRYPTION_KEY` secret |
| Sign-in succeeds but tools fail | Check `VITE_MCP_API_URL` on Worker |
| “Invalid or expired state” | Handshake is one-time. Usually the finish page ran twice (sign-in refresh) or you waited too long. Start Connect again from the AI client. |
| Claude Desktop only | Use `mcp-remote` snippet from Connect page |

Legacy **local stdio** MCP (`npm run mcp` + PAT) remains in `mcp/src/index.ts` for development.
