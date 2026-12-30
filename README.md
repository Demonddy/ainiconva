# Ainiconva

<p align="center">
  <img src="public/logo-mark.svg" alt="Ainiconva" width="72" height="72" />
</p>

<p align="center"><strong>GitHub for AI conversations</strong></p>

your data, your conversations
gain your control now. only on ainiconva encrypted,secure and reliable cloud environment a GitHub for AI conversations. Push, pull, keep, merge, and export chat sessions locally on your computer instantly, or continue in any AI model.

## What it does

- export your chat session from one ai model to any ai model you want.
- Store conversation sessions in the cloud (Supabase)
- View them as a real chat: **your prompts on the left**, **AI replies on the right**
- Export a portable `.ainiconva.html` file that *looks like chat* and embeds machine-readable JSON
- Also export `.ainiconva.json` (`messages: [{ role, content }]`) for ChatGPT / Claude / Cursor
- Connect Cursor or Claude through MCP with an Ainiconva account
- **Terminal CLI:** sign in once, then `list` / `pull` / `push` / `create` / `merge` / `delete` from any shell — `push` does not use client AI tokens
- **Add to AI context:** pull a cloud session into any client chat and continue it

## Pull a session into a client AI

**From the web app:** open a session (or the library) → **Add to AI context** → paste into Cursor, Claude, or ChatGPT.

**From MCP (connected account):** in the client chat, say:

> Pull my Ainiconva session “Auth refactor” and add it to this conversation as context.

That calls `add_to_context`. The model should treat the transcript as prior history and continue from the last message.

## Legal & support

| Document | Path (any host) | Production subdomain |
| --- | --- | --- |
| Terms of Service | `/terms` | https://terms.ainiconva.com |
| Privacy Policy | `/privacy` | https://privacy.ainiconva.com |
| Cookie Policy | `/cookies` | https://cookies.ainiconva.com |
| Support | `/support` | https://support.ainiconva.com |

Emails: `support@ainiconva.com`, `privacy@ainiconva.com`, `legal@ainiconva.com`.  
Domain wiring: **[docs/CUSTOM_DOMAINS.md](docs/CUSTOM_DOMAINS.md)**.

## Web app

```bash
cp .env.example .env
cp .dev.vars.example .dev.vars
cp supabase/functions/.env.example supabase/functions/.env
npm install
npm run dev
```

`.env` is the Vite app. `.dev.vars` is the Worker (`npm run worker:dev`). `supabase/functions/.env` is local `mcp-api` (`ALLOWED_ORIGINS`). Each `*.example` file lists every variable the app, Worker, and MCP API require.

Open `http://localhost:5173`, create an account, then push a session.

The web app is a **Progressive Web App**. After two visits, browsers that support it offer **Install** (Windows, macOS, Linux, Android). On iPhone and iPad use Share → Add to Home Screen. Installed PWAs open without browser controls and can use the service worker cache.

Operators who run the service can open **`/admin`** for accounts, session metadata, MCP tokens, rate limits, and audit. Encrypted chat bodies are not shown. See [docs/ADMIN.md](docs/ADMIN.md).

## Deploy (Cloudflare + Supabase)

Keep **Supabase** for auth, Postgres, encryption, and the MCP API. Host the Vite app on **Cloudflare Workers** static assets (free tier CDN, R2 available separately).

1. In the **new** Cloudflare account, run `npx wrangler login`, then `npm run deploy`.
2. Copy the printed `*.workers.dev` URL.
3. In Supabase Auth: set Site URL to that origin, add it under Redirect URLs, and load the branded email templates from `supabase/templates/` (see [docs/AUTH_EMAIL.md](docs/AUTH_EMAIL.md)).
4. Set Edge Function secret `ALLOWED_ORIGINS` to the same origin (comma-separated if you have a custom domain too).
5. Optional R2 bucket for later file storage: `npm run cf:r2`.

For GitHub deploys, add **Actions** repository variables or secrets:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_MCP_API_URL`

Plus GitHub secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` from the **same** Cloudflare account that owns `ainiconva.*.workers.dev`. Create the token at [API Tokens](https://dash.cloudflare.com/profile/api-tokens).

## MCP

Full guide: **[docs/MCP_SETUP.md](docs/MCP_SETUP.md)** · Deploy remote MCP: **[docs/MCP_REMOTE_DEPLOY.md](docs/MCP_REMOTE_DEPLOY.md)** · **Demo & ads:** **[docs/USER_GUIDE.md](docs/USER_GUIDE.md)**.

**Users (recommended):** In the app, open **Connect**, copy the remote MCP snippet for your client, sign in when prompted. No repo clone.

```json
{
  "mcpServers": {
    "ainiconva": {
      "url": "https://ainiconva.com/mcp"
    }
  }
}
```

Claude Desktop: `npx -y mcp-remote https://ainiconva.com/mcp`

Tools: `list_sessions`, `add_to_context`, `get_session`, `pull_session`, `push_session`, `request_session_upload`, `complete_session_upload`, `list_session_files`, `attach_session_file` (tiny files; inline tool context), `search_sessions`, `merge_sessions`, `keep_session`, `delete_session`, `start_test_connection`, `complete_test_connection`, `admin_accounts`, `admin_sessions`, `admin_session_delete`, `admin_mcp_tokens`, `admin_rate_limits`, `admin_audit`. Prompt: `continue_session`. Resources: `ainiconva://session/{id}`. Push and pull use Markdown (`## User` / `## Assistant`) so the client AI does not pay for a JSON duplicate. Attachments go on the same `push_session` / `pull_session` call (`files` local paths on push; `## Attachment` plus photos/voice on pull). Local PDF/Office convert with `npx ainiconva convert` (Microsoft MarkItDown). Do not inline base64.

**Developers:** Local stdio via `npx ainiconva login` + `npx ainiconva`, or legacy `npm run mcp` with PAT. See `mcp/README.md`.

## Portable file

`.ainiconva.html` opens in a browser as a glass chat transcript. Inside it is:

```html
<script type="application/json" id="ainiconva-session">...</script>
```

Any model can parse that JSON and continue the conversation.

## License

This project is MIT licensed. See [LICENSE](LICENSE).
