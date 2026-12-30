import { conversationMessages, isContextLoadNoise, markdownToMessages, type SessionMessage } from "./format.js";

const ROLES = new Set(["user", "assistant", "system"]);

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function normalizeRole(role: unknown): SessionMessage["role"] | null {
  if (role === "user" || role === "assistant" || role === "system") return role;
  if (role === "human") return "user";
  if (role === "ai" || role === "model" || role === "bot") return "assistant";
  return null;
}

function extractText(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (Array.isArray(value)) {
    return value
      .map((part) => {
        if (typeof part === "string") return part;
        const rec = asRecord(part);
        if (!rec) return "";
        if (rec.type === "tool_use" || rec.type === "tool_result") return "";
        if (typeof rec.text === "string") return rec.text;
        if (typeof rec.content === "string") return rec.content;
        return extractText(rec.content ?? rec.parts);
      })
      .join("\n")
      .trim();
  }
  const rec = asRecord(value);
  if (!rec) return "";
  if (typeof rec.text === "string") return rec.text.trim();
  if (rec.parts) return extractText(rec.parts);
  if (rec.content) return extractText(rec.content);
  return "";
}

function cleanUserText(raw: string): string {
  const query = raw.match(/<user_query>\s*([\s\S]*?)\s*<\/user_query>/i);
  if (query?.[1]) return query[1].trim();
  return raw.replace(/<timestamp>[\s\S]*?<\/timestamp>/gi, "").trim();
}

function toMessage(role: unknown, content: unknown): SessionMessage | null {
  const normalized = normalizeRole(role);
  if (!normalized || !ROLES.has(normalized)) return null;
  let text = extractText(content);
  if (normalized === "user") text = cleanUserText(text);
  if (!text || isContextLoadNoise(text)) return null;
  return { role: normalized, content: text };
}

function mergeConsecutive(messages: SessionMessage[]): SessionMessage[] {
  const out: SessionMessage[] = [];
  for (const message of messages) {
    const last = out[out.length - 1];
    if (last && last.role === message.role) {
      last.content = `${last.content}\n\n${message.content}`;
      continue;
    }
    out.push({ ...message });
  }
  return out;
}

function parseJsonl(raw: string): SessionMessage[] {
  const messages: SessionMessage[] = [];
  for (const line of raw.split(/\r?\n/)) {
    if (!line.trim()) continue;
    try {
      const rec = asRecord(JSON.parse(line));
      if (!rec) continue;
      const nested = asRecord(rec.message);
      const role = rec.role ?? nested?.role;
      const content = nested?.content ?? rec.content ?? rec.text;
      const message = toMessage(role, content);
      if (message) messages.push(message);
    } catch {
      continue;
    }
  }
  return messages;
}

function parseHtml(raw: string): unknown | null {
  const match = raw.match(/<script[^>]*id=["']ainiconva-session["'][^>]*>([\s\S]*?)<\/script>/i);
  if (!match?.[1]) return null;
  try {
    return JSON.parse(match[1].trim()) as unknown;
  } catch {
    return null;
  }
}

function parseObject(parsed: unknown): SessionMessage[] {
  if (Array.isArray(parsed)) {
    return parsed
      .map((item) => {
        const rec = asRecord(item);
        return rec ? toMessage(rec.role ?? rec.author, rec.content ?? rec.text ?? rec.parts) : null;
      })
      .filter((m): m is SessionMessage => Boolean(m));
  }
  const rec = asRecord(parsed);
  if (rec && Array.isArray(rec.messages)) return parseObject(rec.messages);
  return [];
}

export function parseChatInput(raw: string): SessionMessage[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  if (trimmed.includes("\n") && trimmed.split(/\r?\n/).every((line) => !line.trim() || line.trim().startsWith("{"))) {
    const jsonl = parseJsonl(trimmed);
    if (jsonl.length) return conversationMessages(mergeConsecutive(jsonl));
  }

  const fromHtml = parseHtml(trimmed);
  if (fromHtml) {
    const messages = parseObject(fromHtml);
    if (messages.length) return conversationMessages(mergeConsecutive(messages));
  }

  try {
    const parsed = JSON.parse(trimmed) as unknown;
    const messages = parseObject(parsed);
    if (messages.length) return conversationMessages(mergeConsecutive(messages));
  } catch {
    /* not JSON */
  }

  const markdown = markdownToMessages(trimmed);
  if (markdown.length) return conversationMessages(mergeConsecutive(markdown));

  const jsonl = parseJsonl(trimmed);
  return conversationMessages(mergeConsecutive(jsonl));
}

export function titleFromMessages(messages: SessionMessage[]): string {
  const first = messages.find((m) => m.role === "user");
  const text = (first?.content ?? "Untitled session").replace(/\s+/g, " ").trim();
  return text.slice(0, 80) || "Untitled session";
}
