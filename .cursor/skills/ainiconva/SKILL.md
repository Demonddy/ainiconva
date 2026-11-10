---
name: ainiconva
description: >-
  Use the connected Ainiconva cloud for chat sessions: create, push, pull,
  get, merge, keep, delete, search, and file upload. Use when the user types
  /ainiconva-create, /ainiconva-push, /ainiconva-pull, /ainiconva-get,
  /ainiconva-merge, /ainiconva-delete, or /ainiconva-keep, asks to save,
  resume, look up, merge, or delete an Ainiconva conversation, or pastes an
  Ainiconva session URL.
---

# Ainiconva

One skill for the Ainiconva cloud account already connected via MCP. GitHub is source code only. Do not push sessions to Git.

Install: `npx skills add Demonddy/ainiconva --skill ainiconva`

## Shared steps

1. Discover tools on MCP server `ainiconva`. Cursor may prefix the server id with the project name.
2. Resolve a session argument:
   - UUID, or a URL containing `/session/<uuid>`, `/share/<uuid>`, or `ainiconva://session/<uuid>` → use that id.
   - Otherwise `search_sessions`, then `list_sessions` if needed. Unique title match. If several match, ask.
3. Reply with cloud `id`, fetchable `url`, title, and `message_count` unless a command says otherwise.

If the user pastes an Ainiconva session URL plus plain English, load that session first (`pull_session`, or HTTP GET of the full URL including `?s=` when MCP is missing), then do the English request. UUID-only URLs 404. Never use another user's session URL.

Terminal equivalent, no client tokens: `npx ainiconva <create|push|pull|list|merge|delete> …`

## Commands

| User says | Tool | Result |
| --- | --- | --- |
| `/ainiconva-create "title"` | `create_session` | Empty session. Do not send `messages`. `source_platform`: `cursor`. Ask if the title is missing. |
| `/ainiconva-push "title"` | `push_session` | Save this chat. See Push. |
| `/ainiconva-pull "title-or-url"` | `pull_session` or `add_to_context` | Continue it. See Pull. |
| `/ainiconva-get "title-or-url"` | `get_session` | Context only. Do not continue unless asked. |
| `/ainiconva-merge "a" "b"` | `merge_sessions` | New session. Optional third text is the title. Ask if fewer than two sessions. |
| `/ainiconva-keep "title-or-url"` | `keep_session` | Star it (`keep: true`). |
| `/ainiconva-delete "title-or-url"` | `delete_session` | Only when the user explicitly asked to delete. Then stop. Do not pull it. |
| list or search | `list_sessions` / `search_sessions` | Ask which one if they still need to pick. |

## Push

1. `search_sessions` for the title. One exact match → reuse `id`. Several → ask. None → omit `id`.
2. `push_session` with `title`, `source_platform`: `cursor`, and this chat’s user and assistant turns (`role` + `content`). Skip empty tool noise, context-load wrappers, and pull/get recaps. At least one real turn is required. Do not put file bytes in `content`.
3. Files (PNG, photo, poster, HTML, PDF, ZIP, voice, other; max 25 MB): exact byte size and SHA-256, then `request_session_upload` → curl PUT to the **ainiconva.com** `upload_url` (PowerShell: `curl.exe`; if blocked, `alternate_upload_url`) → `complete_session_upload` with `upload_id` and `sha256`. Do not PUT to `supabase.co`. Use `attach_session_file` only under ~48 KB.

`npx ainiconva push "title"` reads the latest Cursor chat. `--file`, `--list-chats`, and `--id` pick another source or update.

## Pull and get

- Pull: treat returned messages as this conversation. Assistant turns are prior replies. Do not recap. One line with `id`, `url`, title, and count, then wait unless the last user turn is unanswered. Photos and voice come through as media. HTML, PDF, and ZIP come through as text with scripts and executables removed. Do not fetch raw file URLs.
- Get: same load, but the summary is metadata for the human. Do not store that summary as an AI turn. Do not continue the conversation unless the user asks.
- No argument: `list_sessions` and ask which one.
- MCP missing: GET the session URL JSON and use `messages`.
