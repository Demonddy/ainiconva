---
name: ainiconva-merge
description: Merge two Ainiconva cloud sessions into a new session. Use when the user types /ainiconva-merge or asks to merge two saved Ainiconva conversations.
disable-model-invocation: true
---

# /ainiconva-merge

Merge two sessions in the Ainiconva cloud account already connected via MCP into a **new** session. Do not use GitHub.

## Arguments

The rest of the user message should name two sessions: source then target, as UUIDs, Ainiconva URLs, or titles (quoted or unquoted). Optional extra text can be the new title.

Examples:

- `/ainiconva-merge "Session A" "Session B"`
- `/ainiconva-merge <source-uuid> <target-uuid> Merged session`

If fewer than two sessions are given, ask for both.

## Steps

1. Discover tools on MCP server `ainiconva` (Cursor may prefix the server id with the project name).
2. Resolve each name:
   - UUID or Ainiconva session URL → extract `id`.
   - Otherwise `search_sessions` / `list_sessions`. Unique title match; if ambiguous, ask.
3. Call `merge_sessions` with `{ "source_id", "target_id", "title"? }`.
4. Reply with the new cloud `id`, `url`, title, and `message_count`.
