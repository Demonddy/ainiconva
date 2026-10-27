---
name: ainiconva-delete
description: Permanently delete an Ainiconva cloud session. Use when the user types /ainiconva-delete or explicitly asks to delete a saved Ainiconva conversation.
disable-model-invocation: true
---

# /ainiconva-delete

Permanently delete one session in the Ainiconva cloud account already connected via MCP. Do not use GitHub. Do not delete unless the user clearly asked to.

## Arguments

The rest of the user message is a session UUID, Ainiconva URL, or title (quoted or unquoted).

Examples:

- `/ainiconva-delete "old draft"`
- `/ainiconva-delete <uuid>`

If no session is given, ask which one. If the title is ambiguous, ask.

## Steps

1. Discover tools on MCP server `ainiconva` (Cursor may prefix the server id with the project name).
2. Resolve the session:
   - UUID or Ainiconva session URL → extract `id`.
   - Otherwise `search_sessions` / `list_sessions`. Unique title match; if ambiguous, ask.
3. Call `delete_session` with `{ "id" }`.
4. Reply with the deleted `id`. Do not pull the session afterward.
