# Ainiconva — user guide, demo script, and advertising copy

Use this when tutoring new users, recording demos, or writing ads. Replace `https://YOUR_APP` with your live Cloudflare Worker URL (shown after `npm run deploy` or in the Cloudflare dashboard).

---

## One-line pitch

**Ainiconva is encrypted cloud storage for AI conversations** — push, pull, merge, and continue chats in any model (Cursor, Claude, ChatGPT, local LLMs) without losing context.

---

## Who it is for

- Developers who switch between AI tools and want one library of chats
- Teams who need shareable, encrypted session links
- Anyone tired of copy-pasting long threads into new chats

---

## 5-minute demo script (live tutoring)

### 1. Sign up (30 s)

1. Open `https://YOUR_APP`
2. **Create account** with email + password (or sign in)
3. You land in **Library** — your session list

**Say:** “Your conversations live in your encrypted cloud account, not in one AI vendor.”

### 2. Create or import a session (1 min)

**Option A — new chat in the app**

1. Library → **New session**
2. Type a few messages in the chat view (user on left, AI on right)

**Option B — import**

1. Library → import `.ainiconva.html` or `.ainiconva.json`
2. Open the session — same chat UI

**Say:** “This is your single source of truth. Export anytime as portable HTML or JSON.”

### 3. Connect an AI client via MCP (2 min)

1. **Connect** (Settings) in the sidebar
2. Copy the **MCP URL**: `https://YOUR_APP/mcp`
3. Pick your client (Cursor, Claude Code, VS Code, etc.) → copy snippet
4. Paste into the client’s MCP settings → restart if needed
5. Browser opens → **Approve** → sign in to Ainiconva

**Say:** “One URL, one login. No repo clone, no manual API keys for normal use.”

### 4. Pull context into the AI (1 min)

In Cursor or Claude, say:

> List my Ainiconva sessions and add **[session title]** to this chat as context. Continue from the last message.

Or from the web app:

1. Open a session → **Add to AI context**
2. Paste the block into any model

**Say:** “The model treats your cloud transcript as prior history — you pick up where you left off.”

### 5. Push from terminal (optional, 30 s)

```bash
npx ainiconva login --app-url https://YOUR_APP
npx ainiconva list
npx ainiconva push "Demo session from Cursor"
```

**Say:** “Push saves this chat to the cloud without burning client AI tokens on summarization.”

---

## Feature map (what to show)

| Feature | Where | What to say |
| --- | --- | --- |
| Encrypted library | Library | “All sessions encrypted at rest in Supabase.” |
| Chat view | `/chat/:id` | “Real chat layout — not a JSON dump.” |
| Share link | Share on session | “Send a read-only link; optional secret.” |
| Merge | Merge page | “Combine two threads into one session.” |
| Export | Chat → Export | “`.ainiconva.html` opens in any browser; JSON works in other tools.” |
| Connect MCP | Connect settings | “Works with Cursor, Claude Code, Antigravity, Lovable, Replit, Windsurf, Cline, Claude Desktop.” |
| CLI | `npx ainiconva` | “Same account as the web — list, pull, push, merge, delete from any terminal.” |
| Profile + locale | Profile | “Display name and language follow you.” |

---

## Example prompts for MCP-connected clients

Copy these into demos:

```
List my Ainiconva sessions.
```

```
Pull my Ainiconva session "Auth refactor" and add it to this conversation as context.
```

```
Push this conversation to Ainiconva with title "Sprint planning notes".
```

```
Search my Ainiconva sessions for "database migration".
```

```
Merge my Ainiconva sessions "Part 1" and "Part 2".
```

---

## Client setup cheat sheet

### Cursor / VS Code / Claude Code (remote URL)

```json
{
  "mcpServers": {
    "ainiconva": {
      "url": "https://YOUR_APP/mcp"
    }
  }
}
```

### Claude Desktop / stdio-only tools

```json
{
  "mcpServers": {
    "ainiconva": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "https://YOUR_APP/mcp"]
    }
  }
}
```

### Terminal (no MCP)

```bash
npx ainiconva login --app-url https://YOUR_APP
npx ainiconva list
npx ainiconva pull "Session title" --context
npx ainiconva merge "Part 1" "Part 2"
npx ainiconva delete "Old draft" --yes
```

Full details: [MCP_SETUP.md](./MCP_SETUP.md)

---

## Advertising angles

### Headlines

- **“GitHub for AI conversations”** — version, share, and merge chat sessions
- **“Your chats, any model”** — one library, every AI client
- **“Stop re-explaining context”** — pull encrypted sessions into Cursor, Claude, or ChatGPT in one step

### Bullets for landing pages / social

- End-to-end encrypted cloud sessions (your data, your account)
- Push and pull from Cursor, Claude, VS Code, and more via MCP
- Share read-only session links with optional secrets
- Export portable `.ainiconva.html` / JSON files
- Terminal CLI: `npx ainiconva list | pull | push` — no extra AI cost on push
- 11 UI languages

### Objection handlers

| Objection | Response |
| --- | --- |
| “Another chat app?” | It’s a **library** for conversations you already have in AI tools — not a replacement chat UI. |
| “Is my data safe?” | Encrypted at rest; you control exports and tokens; revoke MCP tokens anytime in Connect. |
| “Setup looks hard.” | Copy one URL in Connect → paste in MCP settings → sign in once in the browser. |
| “Vendor lock-in?” | Export HTML/JSON anytime; MCP works with many clients. |

---

## Operator checklist before public launch

Run through this once before ads go live:

- [ ] `npm run build` passes locally
- [ ] `npm run deploy` (or CI on `main`) succeeded — note the `*.workers.dev` URL
- [ ] Supabase Auth: **Site URL** and **Redirect URLs** include your Worker origin
- [ ] Edge Function secret `ALLOWED_ORIGINS` includes the same origin
- [ ] Cloudflare Worker secret **`COOKIE_ENCRYPTION_KEY`** is set (required for MCP OAuth)
- [ ] Worker vars: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_MCP_API_URL`
- [ ] Test: open app → sign in → library → create session
- [ ] Test: Connect → copy MCP URL → connect from Cursor → list sessions tool works
- [ ] Optional: `cd mcp && npm publish --access public` for `npx ainiconva` (requires `npm login`)

See [MCP_REMOTE_DEPLOY.md](./MCP_REMOTE_DEPLOY.md) for deploy details.

---

## Support flow for tutors

1. **Can’t sign in** → check Supabase redirect URLs match app origin
2. **MCP connection fails** → confirm `COOKIE_ENCRYPTION_KEY` on Worker; retry OAuth from client settings
3. **Empty library** → push or import a session first; confirm same account as MCP login
4. **CLI “not signed in”** → run `npx ainiconva login --app-url https://YOUR_APP` again

---

## Privacy one-liner (for ads)

Sessions are stored encrypted in your account. Share links are optional and can include a secret. Downloads leave our cloud once they’re on your device — see in-app Privacy page.
