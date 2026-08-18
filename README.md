# Ainiconva

your data, your conversations
gain your control now. only on ainiconva encrypted,secure and reliable cloud environment a GitHub for AI conversations. Push, pull, keep, merge, and export chat sessions locally on your computer instantly or use any ai model even your local LLM for context and ccontinue chatting anytime, as you want.

## What it does

- Store conversation sessions in the cloud (Supabase)
- View them as a real chat: **your prompts on the left**, **AI replies on the right**
- Export a portable `.ainiconva.html` file that *looks like chat* and embeds machine-readable JSON
- Also export `.ainiconva.json` (`messages: [{ role, content }]`) for ChatGPT / Claude / Cursor
- Connect Cursor or Claude through MCP with an Ainiconva access token

## Web app

```bash
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`, create an account, then push a session.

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

Tools: `list_sessions`, `get_session`, `pull_session`, `push_session`, `search_sessions`, `merge_sessions`, `keep_session`.

## Portable file

`.ainiconva.html` opens in a browser as a glass chat transcript. Inside it is:

```html
<script type="application/json" id="ainiconva-session">...</script>
```

Any model can parse that JSON and continue the conversation.
