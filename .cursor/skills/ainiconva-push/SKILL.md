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
4. For each PNG, photo, poster, HTML, or other file the user wants stored:
   - Get the exact byte size (`wc -c`, `stat`, or `(Get-Item f).Length`) and SHA-256 (`sha256sum` / `shasum -a 256` / `(Get-FileHash f -Algorithm SHA256).Hash`).
   - Call `request_session_upload` with `session_id`, `name`, `mime`, and `size`.
   - Run the returned curl command (PowerShell: `curl.exe`) against the **ainiconva.com** `upload_url`. Do **not** PUT to `supabase.co` (agent sandboxes often block it). Do **not** type base64 into a tool.
   - Call `complete_session_upload` with `upload_id` and `sha256`.
   - Only use `attach_session_file` for files under ~48 KB.
5. Reply with the cloud `id`, `url`, title, and `message_count`.

Pulling (`add_to_context` or `pull_session`) loads that session’s photos into the chat as images, and its HTML, PDF, and ZIP as text. Scripts, hidden instructions, and executables are removed. Do not fetch raw file URLs.
