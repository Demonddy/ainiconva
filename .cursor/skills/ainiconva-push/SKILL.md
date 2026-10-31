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

You can also push from a terminal without spending client tokens:

```bash
npx ainiconva push "Cursor MCP connection test"
```

That reads the latest Cursor chat for this project. Use `--file chat.json` for an export, `--list-chats` to pick another, or `--id` to update a cloud session.

## Steps

1. Discover tools on MCP server `ainiconva` (Cursor may prefix the server id with the project name).
2. Call `search_sessions` with the title. If one session matches that title exactly, reuse its `id` to update; if several match, ask which one; if none match, omit `id` to create.
3. Call `push_session` with:
   - `title`
   - `id` when updating
   - `source_platform`: `"cursor"`
   - `messages`: this chat’s user and assistant turns (`role` + `content`). Skip empty tool-only noise, Ainiconva context-load wrappers, and pull/get recaps — those must not be stored as AI responses. At least one real conversation message is required. Do not put image or HTML file bytes in `content`.
4. For each PNG, photo, poster, or other file the user wants stored, call `attach_session_file` with the session `id`, filename, MIME type, and raw base64 of the file.
5. Reply with the cloud `id`, `url`, title, and `message_count`.
