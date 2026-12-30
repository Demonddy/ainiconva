import { readFile } from "node:fs/promises";
import { sessionToContextPrompt, type SessionFile, type SessionMessage } from "./format.js";
import { flagValue, flagValues, hasFlag } from "./config.js";
import { clearAccountTokens, resolveAccount } from "./account.js";
import type { ApiCall } from "./apiClient.js";
import { attachLocalFiles } from "./attachLocalFiles.js";
import { parseChatInput, titleFromMessages } from "./parseChat.js";
import { listCursorChats, loadCursorChat } from "./cursorChat.js";
import { convertLocalFileToMarkdown } from "./markitdownConvert.js";

type ListedSession = {
  id: string;
  title: string;
  source_model?: string | null;
  source_platform?: string | null;
  message_count?: number | null;
  updated_at?: string | null;
  url?: string;
};

type PulledSession = {
  id: string;
  title: string;
  url?: string;
  source?: { platform?: string | null; model?: string | null };
  messages: Array<{
    role: string;
    content: string;
    model?: string | null;
    created_at?: string;
  }>;
};

const UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/i;

function printJson(data: unknown) {
  console.log(JSON.stringify(data, null, 2));
}

function positional(argv: string[]): string[] {
  return argv.filter((arg) => !arg.startsWith("-"));
}

async function resolveSessionId(callApi: ApiCall, ref: string): Promise<string> {
  const uuid = ref.match(UUID_RE)?.[0];
  if (uuid) return uuid;
  const needle = ref.trim();
  if (needle.length < 2) throw new Error("Provide a session id, URL, or title");
  const listed = (await callApi("list_sessions")) as { sessions?: ListedSession[] };
  const exact = (listed.sessions ?? []).filter((s) => s.title.toLowerCase() === needle.toLowerCase());
  if (exact.length === 1) return exact[0].id;
  if (exact.length > 1) {
    throw new Error(`Several sessions titled “${needle}”. Use the UUID.`);
  }
  const partial = (listed.sessions ?? []).filter((s) => s.title.toLowerCase().includes(needle.toLowerCase()));
  if (partial.length === 1) return partial[0].id;
  const search = (await callApi("search_sessions", { query: needle.slice(0, 120) })) as {
    sessions?: ListedSession[];
    matched_ids?: string[];
  };
  const id = search.sessions?.[0]?.id ?? search.matched_ids?.[0];
  if (!id) throw new Error(`No Ainiconva session matched “${needle}”`);
  return id;
}

function asSessionFile(pulled: PulledSession): SessionFile & { id: string } {
  const messages: SessionMessage[] = pulled.messages
    .filter((m) => m.role === "user" || m.role === "assistant" || m.role === "system")
    .map((m) => ({
      role: m.role as SessionMessage["role"],
      content: m.content,
      ...(m.model ? { model: m.model } : {}),
      ...(m.created_at ? { created_at: m.created_at } : {}),
    }));
  return {
    format: "ainiconva/v1",
    id: pulled.id,
    title: pulled.title,
    source: {
      platform: pulled.source?.platform ?? "ainiconva",
      model: pulled.source?.model ?? undefined,
    },
    messages,
  };
}

export async function runWhoami(argv: string[]) {
  const account = await resolveAccount(argv);
  const listed = (await account.callApi("list_sessions")) as { sessions?: ListedSession[] };
  console.log(`Account: ${account.email ?? "(signed in)"}`);
  console.log(`App:     ${account.appUrl}`);
  console.log(`API:     ${account.apiUrl}`);
  console.log(`Sessions: ${(listed.sessions ?? []).length}`);
}

export async function runLogout() {
  await clearAccountTokens();
  console.log("Signed out of the Ainiconva CLI. MCP client login is unchanged.");
}

export async function runList(argv: string[]) {
  const { callApi } = await resolveAccount(argv);
  const listed = (await callApi("list_sessions")) as { sessions?: ListedSession[] };
  const rows = listed.sessions ?? [];
  if (hasFlag(argv, ["--json"])) {
    printJson(rows);
    return;
  }
  if (!rows.length) {
    console.log("No sessions yet.");
    return;
  }
  for (const row of rows) {
    const count = row.message_count ?? 0;
    const updated = row.updated_at ? row.updated_at.slice(0, 10) : "";
    console.log(`${row.id}  ${count.toString().padStart(3)}  ${updated}  ${row.title}`);
  }
}

export async function runSearch(argv: string[]) {
  const query = positional(argv).join(" ").trim();
  if (query.length < 2) throw new Error("Usage: npx ainiconva search <text>");
  const { callApi } = await resolveAccount(argv);
  printJson(await callApi("search_sessions", { query: query.slice(0, 120) }));
}

export async function runGet(argv: string[]) {
  const ref = positional(argv).join(" ").trim();
  if (!ref) throw new Error("Usage: npx ainiconva get <id-or-title>");
  const { callApi } = await resolveAccount(argv);
  const id = await resolveSessionId(callApi, ref);
  printJson(await callApi("get_session", { id }));
}

export async function runPull(argv: string[]) {
  const rest = positional(argv);
  const ref = rest.join(" ").trim();
  if (!ref) throw new Error("Usage: npx ainiconva pull <id-or-title> [--context]");
  const { callApi } = await resolveAccount(argv);
  const id = await resolveSessionId(callApi, ref);
  const pulled = (await callApi("pull_session", { id })) as PulledSession;
  if (hasFlag(argv, ["--context"])) {
    console.log(sessionToContextPrompt(asSessionFile(pulled)));
    return;
  }
  printJson(pulled);
}

export async function runKeep(argv: string[]) {
  const off = hasFlag(argv, ["--off", "--unkeep"]);
  const ref = positional(argv).join(" ").trim();
  if (!ref) throw new Error("Usage: npx ainiconva keep <id-or-title> [--off]");
  const { callApi } = await resolveAccount(argv);
  const id = await resolveSessionId(callApi, ref);
  printJson(await callApi("keep_session", { id, keep: !off }));
}

export function parseAttachArgs(argv: string[]): { ref: string; files: string[] } {
  const files = flagValues(argv, ["--file", "-f", "--attach"]);
  const skip = new Set(files);
  const ref = argv.filter((arg) => !arg.startsWith("-") && !skip.has(arg)).join(" ").trim();
  if (!ref || !files.length) {
    throw new Error("Usage: npx ainiconva attach <id-or-title> --file poster.png [--file notes.pdf]");
  }
  return { ref, files };
}

export async function runAttach(argv: string[]) {
  const { ref, files } = parseAttachArgs(argv);
  const { callApi } = await resolveAccount(argv);
  const id = await resolveSessionId(callApi, ref);
  const result = await attachLocalFiles(
    id,
    files.map((path) => ({ path })),
    callApi,
  );
  printJson({ id, attached: result.attached, errors: result.errors });
  if (result.errors.length) throw new Error(result.errors.join("\n"));
}

export async function runConvert(argv: string[]) {
  const filePath = flagValue(argv, ["--file", "-f"]) || positional(argv).join(" ").trim();
  if (!filePath) {
    throw new Error("Usage: npx ainiconva convert <file>   (PDF, Office, HTML, image, audio, zip, …)");
  }
  const { name, markdown } = await convertLocalFileToMarkdown(filePath);
  if (hasFlag(argv, ["--json"])) {
    printJson({ name, markdown });
    return;
  }
  console.log(markdown);
}

export async function runCreate(argv: string[]) {
  const title = positional(argv).join(" ").trim();
  if (!title) throw new Error("Usage: npx ainiconva create <title>");
  const { callApi } = await resolveAccount(argv);
  printJson(await callApi("create_session", { title, source_platform: "cli" }));
}

export function parseMergeArgs(argv: string[]): { source: string; target: string; title: string } {
  const refs = positional(argv);
  if (refs.length < 2) {
    throw new Error('Usage: npx ainiconva merge <source> <target> [--title "Merged session"]');
  }
  const title = flagValue(argv, ["--title", "-t"]) || (refs.length > 2 ? refs.slice(2).join(" ").trim() : "");
  return {
    source: refs[0],
    target: refs[1],
    title: title || "Merged session",
  };
}

export async function runMerge(argv: string[]) {
  const { source, target, title } = parseMergeArgs(argv);
  const { callApi } = await resolveAccount(argv);
  const sourceId = await resolveSessionId(callApi, source);
  const targetId = await resolveSessionId(callApi, target);
  if (sourceId === targetId) throw new Error("Pick two different sessions");
  printJson(await callApi("merge_sessions", { source_id: sourceId, target_id: targetId, title }));
}

export function parseDeleteArgs(argv: string[]): { ref: string; yes: boolean } {
  const ref = positional(argv).join(" ").trim();
  if (!ref) throw new Error("Usage: npx ainiconva delete <id-or-title> --yes");
  return { ref, yes: hasFlag(argv, ["--yes", "-y"]) };
}

export async function runDelete(argv: string[]) {
  const { ref, yes } = parseDeleteArgs(argv);
  if (!yes) {
    throw new Error("Refusing to delete without --yes. Usage: npx ainiconva delete <id-or-title> --yes");
  }
  const { callApi } = await resolveAccount(argv);
  const id = await resolveSessionId(callApi, ref);
  printJson(await callApi("delete_session", { id }));
}

async function readStdin(): Promise<string> {
  if (process.stdin.isTTY) return "";
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString("utf8");
}

async function existingIdByTitle(callApi: ApiCall, title: string): Promise<string | undefined> {
  const listed = (await callApi("list_sessions")) as { sessions?: ListedSession[] };
  const exact = (listed.sessions ?? []).filter((s) => s.title.toLowerCase() === title.toLowerCase());
  if (exact.length === 1) return exact[0].id;
  if (exact.length > 1) {
    throw new Error(`Several sessions titled “${title}”. Pass --id <uuid> or --new.`);
  }
  return undefined;
}

export async function runPush(argv: string[]) {
  if (hasFlag(argv, ["--list-chats"])) {
    const chats = await listCursorChats();
    if (!chats.length) {
      console.log("No Cursor chats in this folder.");
      return;
    }
    for (const chat of chats) {
      const when = new Date(chat.mtimeMs).toISOString().slice(0, 19).replace("T", " ");
      console.log(`${chat.id}  ${when}`);
    }
    return;
  }

  const filePath = flagValue(argv, ["--file", "-f"]);
  const attachments = flagValues(argv, ["--attach"]);
  const chatId = flagValue(argv, ["--chat"]);
  const explicitId = flagValue(argv, ["--id"]);
  const platform = flagValue(argv, ["--platform"]) || (filePath ? "import" : "cursor");
  const forceNew = hasFlag(argv, ["--new"]);
  const useCursor = hasFlag(argv, ["--cursor"]) || (!filePath && process.stdin.isTTY);

  let messages: SessionMessage[] = [];
  let sourceNote = "";

  if (filePath) {
    messages = parseChatInput(await readFile(filePath, "utf8"));
    sourceNote = filePath;
  } else if (useCursor) {
    const loaded = await loadCursorChat(chatId || undefined);
    messages = loaded.messages;
    sourceNote = `Cursor ${loaded.chat.id}`;
  } else {
    messages = parseChatInput(await readStdin());
    sourceNote = "stdin";
  }

  if (!messages.length) {
    throw new Error(
      "No conversation turns to push. Use --cursor (current Cursor chat), --file chat.md / chat.json, or pipe Markdown or JSON.",
    );
  }

  const skipTitle = new Set([filePath, chatId, explicitId, ...attachments].filter(Boolean));
  const title =
    positional(argv)
      .filter((word) => !skipTitle.has(word))
      .join(" ")
      .trim() || titleFromMessages(messages);
  const { callApi } = await resolveAccount(argv);
  let id = explicitId || undefined;
  if (!id && !forceNew) id = await existingIdByTitle(callApi, title);

  const result = (await callApi("push_session", {
    title: title.slice(0, 200),
    id,
    messages: messages.map((m) => ({ role: m.role, content: m.content, model: m.model })),
    source_platform: platform.slice(0, 40),
  })) as { id?: string; url?: string; message_count?: number };

  console.log(id ? `Updated ${title}` : `Pushed ${title}`);
  if (sourceNote) console.log(`From: ${sourceNote}`);
  if (result.id) console.log(`id:    ${result.id}`);
  if (result.url) console.log(`url:   ${result.url}`);
  console.log(`turns: ${result.message_count ?? messages.length}`);

  const sessionId = result.id;
  if (attachments.length && sessionId) {
    const uploaded = await attachLocalFiles(
      sessionId,
      attachments.map((path) => ({ path })),
      callApi,
    );
    for (const file of uploaded.attached) console.log(`file:  ${file.name}`);
    if (uploaded.errors.length) throw new Error(uploaded.errors.join("\n"));
  }
}
