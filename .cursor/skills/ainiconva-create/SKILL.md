---
name: ainiconva-create
description: Create a named empty Ainiconva cloud session. Use when the user types /ainiconva-create or asks to create a new Ainiconva session by title.
disable-model-invocation: true
---

# /ainiconva-create

Create a **named empty session** in the Ainiconva cloud account already connected via MCP. Do not dump this chat. Do not push to GitHub.

## Arguments

The rest of the user message after the command is the session title (quoted or unquoted).

Examples:

- `/ainiconva-create "my new project ainiconva"`
- `/ainiconva-create my new project ainiconva`

If no title is given, ask for one.

## Steps

1. Discover tools on MCP server `ainiconva` (Cursor may prefix the server id with the project name).
2. Call `create_session` with `{ "title": "<title>", "source_platform": "cursor" }`. Do not send `messages`.
3. Reply with the cloud `id`, fetchable `url` (`{AINICONVA_URL}/session/<id>`), title, and `message_count`. The user can paste that URL in any AI chat; the model can GET the conversation without MCP.
