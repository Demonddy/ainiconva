#!/usr/bin/env node
import { runLocalMcpServer } from "./server.js";
import { openConnectPage, runOAuthLogin, runRemoteMcpProxy } from "./oauth-proxy.js";
import { runAccountLogin } from "./cli-login.js";
import { hasFlag } from "./config.js";
import {
  runAttach,
  runConvert,
  runCreate,
  runDelete,
  runGet,
  runKeep,
  runList,
  runLogout,
  runMerge,
  runPull,
  runPush,
  runSearch,
  runWhoami,
} from "./commands.js";

const argv = process.argv.slice(2);
const cmd = argv[0];
const rest = argv.slice(1);

function hasLocalPat() {
  return Boolean(process.env.AINICONVA_TOKEN?.trim() && process.env.AINICONVA_URL?.trim());
}

function printHelp() {
  console.log(`Ainiconva

Sign in once, then use your cloud account from this terminal.

  npx ainiconva login --app-url https://YOUR_APP
  npx ainiconva list
  npx ainiconva pull "Session title"
  npx ainiconva get <id>
  npx ainiconva search <text>
  npx ainiconva push "Session title" --attach poster.png
  npx ainiconva create "New chat"
  npx ainiconva merge "Part 1" "Part 2"
  npx ainiconva keep <id>
  npx ainiconva convert notes.pdf
  npx ainiconva delete <id> --yes
  npx ainiconva whoami
  npx ainiconva logout

Commands:
  login [--app-url URL]     Browser sign-in to your Ainiconva account
  login --token ain_live_…  Sign in with a personal access token (CI)
  login --mcp               MCP OAuth for stdio AI clients (mcp-remote)
  connect                   Open Connect settings in the app
  list [--json]             List your cloud sessions
  search <text>             Search titles and messages
  get <id-or-title>         Print a session as JSON
  pull <id-or-title>        Same as get; add --context to print paste-ready Markdown context
  push [title]              Save a chat to the cloud without using client AI tokens
                            --cursor (default in a terminal): this Cursor workspace chat
                            --file chat.md | chat.json | --chat <uuid> | pipe Markdown or JSON
                            --attach poster.png (repeatable) with the same push
                            --id <uuid> to update, --new to always create, --list-chats
  attach <id> --file <path> Add attachments to an existing session (used by push too)
  create <title>            Create an empty cloud session
  merge <a> <b>             Merge two sessions into a new one (--title)
  keep <id-or-title>        Star a session (--off to unstar)
  convert <file>            File → Markdown via Microsoft MarkItDown (local files only)
  delete <id-or-title>      Permanently delete a session (requires --yes)
  whoami                    Show the signed-in account
  logout                    Forget CLI tokens (does not revoke MCP)

Environment:
  AINICONVA_APP_URL         Deployed app origin
  AINICONVA_TOKEN + AINICONVA_URL   Legacy PAT for CI / stdio MCP

AI clients (Cursor, Claude): add https://YOUR_APP/mcp and sign in when prompted.
No-args invocation still starts the MCP stdio bridge.
`);
}

async function runCli() {
  try {
    if (cmd === "help" || cmd === "--help" || cmd === "-h") {
      printHelp();
      return;
    }
    if (cmd === "login" || cmd === "--login") {
      if (hasFlag(rest, ["--mcp"])) await runOAuthLogin(rest);
      else await runAccountLogin(rest);
      return;
    }
    if (cmd === "connect" || cmd === "setup") {
      await openConnectPage(rest);
      return;
    }
    if (cmd === "logout") {
      await runLogout();
      return;
    }
    if (cmd === "whoami") {
      await runWhoami(rest);
      return;
    }
    if (cmd === "list" || cmd === "ls") {
      await runList(rest);
      return;
    }
    if (cmd === "search") {
      await runSearch(rest);
      return;
    }
    if (cmd === "get") {
      await runGet(rest);
      return;
    }
    if (cmd === "pull") {
      await runPull(rest);
      return;
    }
    if (cmd === "keep") {
      await runKeep(rest);
      return;
    }
    if (cmd === "push") {
      await runPush(rest);
      return;
    }
    if (cmd === "create") {
      await runCreate(rest);
      return;
    }
    if (cmd === "convert") {
      await runConvert(rest);
      return;
    }
    if (cmd === "attach") {
      await runAttach(rest);
      return;
    }
    if (cmd === "merge") {
      await runMerge(rest);
      return;
    }
    if (cmd === "delete" || cmd === "rm") {
      await runDelete(rest);
      return;
    }

    if (cmd) {
      console.error(`Unknown command: ${cmd}`);
      printHelp();
      process.exit(1);
    }

    if (hasLocalPat()) {
      await runLocalMcpServer();
      return;
    }
    await runRemoteMcpProxy(argv);
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  }
}

await runCli();
