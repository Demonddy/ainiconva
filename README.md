# Ainiconva

your data, your conversations
gain your control now. only on ainiconva encrypted,secure and reliable cloud environment a GitHub for AI conversations. Push, pull, keep, merge, and export chat sessions locally on your computer instantly or use any ai model even your local LLM for context and continue chatting anytime, as you want.

## What it does

- Store conversation sessions in the cloud (Supabase)
- View them as a real chat: **your prompts on the left**, **AI replies on the right**
- Export a portable `.ainiconva.html` file that *looks like chat* and embeds machine-readable JSON
- Also export `.ainiconva.json` (`messages: [{ role, content }]`) for ChatGPT / Claude / Cursor
- Connect Cursor or Claude through MCP with an Ainiconva access token
- **Add to AI context:** pull a cloud session into any client chat and continue it

## Pull a session into a client AI

**From the web app:** open a session (or the library) → **Add to AI context** → paste into Cursor, Claude, or ChatGPT.

**From MCP (connected account):** in the client chat, say:

> Pull my Ainiconva session “Auth refactor” and add it to this conversation as context.

That calls `add_to_context`. The model should treat the transcript as prior history and continue from the last message.

## Web app

```bash
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`, create an account, then push a session.

## Deploy (Cloudflare + Supabase)

Keep **Supabase** for auth, Postgres, encryption, and the MCP API. Host the Vite app on **Cloudflare Workers** static assets (free tier CDN, R2 available separately).

1. In the **new** Cloudflare account, run `npx wrangler login`, then `npm run deploy`.
2. Copy the printed `*.workers.dev` URL.
3. In Supabase Auth: set Site URL to that origin, and add it under Redirect URLs.
4. Set Edge Function secret `ALLOWED_ORIGINS` to the same origin (comma-separated if you have a custom domain too).
5. Optional R2 bucket for later file storage: `npm run cf:r2`.

For GitHub deploys, add **Actions** repository variables or secrets (not Cloudflare Worker runtime bindings — Vite inlines these at build time):

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_MCP_API_URL`

Plus secrets `CLOUDFLARE_API_TOKEN` (Account / Workers Scripts / Edit) and `CLOUDFLARE_ACCOUNT_ID`. Push to `main`. If Cloudflare Workers Builds is also connected to this repo, set the same `VITE_*` values there or turn that build off so it does not overwrite GitHub Actions.

## MCP

1. In the web app, open **Connect** and create a personal access token.
2. From this repo, add to Cursor MCP settings:

```json
{
  "mcpServers": {
    "ainiconva": {
      "command": "npx",
      "args": ["tsx", "./mcp/src/index.ts"],
      "env": {
        "AINICONVA_TOKEN": "ain_live_...",
        "AINICONVA_URL": "https://tbynfezctaigvtyqkkll.supabase.co/functions/v1/mcp-api"
      }
    }
  }
}
```

Tools: `list_sessions`, `add_to_context`, `get_session`, `pull_session`, `push_session`, `search_sessions`, `merge_sessions`, `keep_session`. Prompt: `continue_session`. Resources: `ainiconva://session/{id}`.

## Portable file

`.ainiconva.html` opens in a browser as a glass chat transcript. Inside it is:

```html
<script type="application/json" id="ainiconva-session">...</script>
```

Any model can parse that JSON and continue the conversation.
