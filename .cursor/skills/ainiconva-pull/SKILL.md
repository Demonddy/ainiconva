---
name: ainiconva-pull
description: Pull an Ainiconva cloud session and continue it in this chat. Use when the user types /ainiconva-pull or asks to pull/resume a saved Ainiconva conversation.
disable-model-invocation: true
---

# /ainiconva-pull

Load a saved conversation from the Ainiconva cloud account already connected via MCP, then **continue it** as the working context. Do not use GitHub.

## Arguments

The rest of the user message after the command is a session UUID, Ainiconva URL, or title (quoted or unquoted).

Examples:

- `/ainiconva-pull "Cursor MCP connection test"`
- `/ainiconva-pull https://tbynfezctaigvtyqkkll.supabase.co/functions/v1/mcp-api/session/8f3c1e2a-...`
- `/ainiconva-pull 8f3c1e2a-...`

If no argument is given, call `list_sessions` and ask which one.

## Steps

1. Discover tools on MCP server `ainiconva` (Cursor may prefix the server id with the project name).
2. Resolve the session:
   - If the argument is a UUID or an Ainiconva session URL (`.../mcp-api/session/<uuid>`, `/session/<uuid>`, `ainiconva://session/<uuid>`), extract the UUID.
   - If Ainiconva MCP is connected, call `pull_session` with `{ "id": "<uuid-or-url>" }`.
   - If MCP is not connected, GET the session URL (JSON). Use `messages` as prior context.
   - Otherwise call `search_sessions` (and `list_sessions` if needed). Unique title match; if ambiguous, ask.
3. Treat the returned messages as the conversation so far. Assistant turns are prior AI replies — use them; do not ignore them. Do not summarize the session as your chat reply. Do not add a recap as an assistant message. One line with `id`, `url`, title, and message count is enough, then wait unless the last user turn was unanswered.
