import { readdir, readFile, stat } from "node:fs/promises";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { parseChatInput } from "./parseChat.js";
import type { SessionMessage } from "./format.js";

export type CursorChatRef = {
  id: string;
  path: string;
  mtimeMs: number;
};

function workspaceSlug(cwd: string): string {
  return resolve(cwd)
    .replace(/\\/g, "/")
    .replace(/^([A-Za-z]):/, (_, drive: string) => drive.toLowerCase())
    .replace(/[:/]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function cursorTranscriptsDir(cwd = process.cwd()): string {
  const override = process.env.CURSOR_TRANSCRIPTS_DIR?.trim();
  if (override) return override;
  return join(homedir(), ".cursor", "projects", workspaceSlug(cwd), "agent-transcripts");
}

async function collectJsonl(dir: string, acc: CursorChatRef[]): Promise<void> {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "subagents") continue;
      await collectJsonl(path, acc);
      continue;
    }
    if (!entry.name.endsWith(".jsonl")) continue;
    const info = await stat(path);
    acc.push({
      id: entry.name.replace(/\.jsonl$/i, ""),
      path,
      mtimeMs: info.mtimeMs,
    });
  }
}

export async function listCursorChats(cwd = process.cwd()): Promise<CursorChatRef[]> {
  const chats: CursorChatRef[] = [];
  await collectJsonl(cursorTranscriptsDir(cwd), chats);
  return chats.sort((a, b) => b.mtimeMs - a.mtimeMs);
}

export async function loadCursorChat(id?: string, cwd = process.cwd()): Promise<{
  chat: CursorChatRef;
  messages: SessionMessage[];
}> {
  const chats = await listCursorChats(cwd);
  if (!chats.length) {
    throw new Error(
      `No Cursor chats found for this folder (${cursorTranscriptsDir(cwd)}). Open the project in Cursor first, or pass --file.`,
    );
  }
  const chat = id ? chats.find((c) => c.id === id || c.path.includes(id)) : chats[0];
  if (!chat) throw new Error(`No Cursor chat matched ${id}`);
  const raw = await readFile(chat.path, "utf8");
  const messages = parseChatInput(raw);
  if (!messages.length) throw new Error("That Cursor chat has no user/assistant turns to push.");
  return { chat, messages };
}
