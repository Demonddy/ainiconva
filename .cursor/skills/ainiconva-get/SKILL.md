---
name: ainiconva-get
description: Fetch an Ainiconva cloud session for context without continuing it. Use when the user types /ainiconva-get or asks to look up a saved Ainiconva session.
disable-model-invocation: true
---

# /ainiconva-get

Fetch a saved session from the Ainiconva cloud account already connected via MCP **for context only**. Do not assume we are continuing it. Do not use GitHub.

## Arguments

The rest of the user message after the command is a session UUID, Ainiconva URL, or title (quoted or unquoted).

Examples:

- `/ainiconva-get "Cursor MCP connection test"`
- `/ainiconva-get https://tbynfezctaigvtyqkkll.supabase.co/functions/v1/mcp-api/session/8f3c1e2a-...`
- `/ainiconva-get 8f3c1e2a-...`

If no argument is given, call `list_sessions` and ask which one.

## Steps

1. Discover tools on MCP server `ainiconva` (Cursor may prefix the server id with the project name).
2. Resolve the session:
   - If the argument is a UUID or an Ainiconva session URL (`.../mcp-api/session/<uuid>`, `/session/<uuid>`, `ainiconva://session/<uuid>`), extract the UUID.
   - If Ainiconva MCP is connected, call `get_session` with `{ "id": "<uuid-or-url>" }`.
   - If MCP is not connected, GET the session URL (JSON) and summarize it.
   - Otherwise call `search_sessions` (and `list_sessions` if needed). Unique title match; if ambiguous, ask.
3. Reply with `id`, `url`, title, message count, and a short summary for the human reading this chat. That summary is metadata, not an AI turn in the saved session — do not push it. Do not continue the pulled conversation unless the user then asks to.
