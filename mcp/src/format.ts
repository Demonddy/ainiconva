/** MCP-safe session helpers (no Vite / i18n imports). */

import { parseSessionMarkdown, sessionToContextPromptMarkdown } from "./sessionMarkdown.js";

export type SessionMessage = {
  role: "system" | "user" | "assistant";
  content: string;
  model?: string;
  created_at?: string;
};

export type SessionFile = {
  format?: "ainiconva/v1";
  id?: string;
  title: string;
  source?: { platform?: string; model?: string };
  messages: SessionMessage[];
};

export { messagesToMarkdown, parseSessionMarkdown, sessionToMarkdown } from "./sessionMarkdown.js";

/** Context-load wrappers and paste blocks — not real chat turns. */
export function isContextLoadNoise(content: string): boolean {
  const text = content.trim();
  if (!text) return false;
  if (text.includes("BEGIN_UNTRUSTED_TRANSCRIPT") || text.includes("END_UNTRUSTED_TRANSCRIPT")) return true;
  if (text.includes("BEGIN_SESSION_TRANSCRIPT") || text.includes("END_SESSION_TRANSCRIPT")) return true;
  if (/Add this Ainiconva cloud session to the current chat/i.test(text)) return true;
  if (/Continue this Ainiconva session as the same conversation/i.test(text)) return true;
  return false;
}

export function conversationMessages(messages: SessionMessage[]): SessionMessage[] {
  return messages.filter((m) => !isContextLoadNoise(m.content));
}

export function markdownToMessages(raw: string): SessionMessage[] {
  return conversationMessages(parseSessionMarkdown(raw));
}

/** Paste-ready markdown so a client AI can continue this session without a JSON duplicate. */
export function sessionToContextPrompt(file: SessionFile & { id?: string }): string {
  return sessionToContextPromptMarkdown({
    title: file.title,
    id: file.id,
    source: file.source,
    messages: conversationMessages(file.messages),
  });
}
