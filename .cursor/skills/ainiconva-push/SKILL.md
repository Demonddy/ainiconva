---
name: ainiconva-push
description: Save or update this Cursor chat as an Ainiconva cloud session. Use when the user types /ainiconva-push or asks to push the current conversation to Ainiconva.
disable-model-invocation: true
---

# /ainiconva-push

Save this chat to the Ainiconva cloud account already connected via MCP. Do not push to GitHub.

## Arguments

The rest of the user message after the command is the session title (quoted or unquoted).

Examples:

- `/ainiconva-push "Cursor MCP connection test"`
- `/ainiconva-push Cursor MCP connection test`

If no title is given, ask for one.

## Steps

1. Discover tools on MCP server `ainiconva` (Cursor may prefix the server id with the project name).
2. Call `search_sessions` with the title. If one session matches that title exactly, reuse its `id` to update; if several match, ask which one; if none match, omit `id` to create.
3. Call `push_session` with:
   - `title`
   - `id` when updating
   - `source_platform`: `"cursor"`
   - `messages`: this chat’s user and assistant turns (`role` + `content`). Skip empty tool-only noise. At least one message is required.
4. Reply with the cloud `id`, `url`, title, and `message_count`.
