const UUID_EXTRACT =
  /[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/i;

import { publicEnv } from "./runtimeEnv";

const DEFAULT_MCP_API = "https://tbynfezctaigvtyqkkll.supabase.co/functions/v1/mcp-api";

export function mcpApiBase() {
  return (publicEnv().VITE_MCP_API_URL || DEFAULT_MCP_API).replace(/\/$/, "");
}

export function sessionViewPath(id: string, secret?: string) {
  const path = `/share/${id}`;
  return secret ? `${path}?s=${encodeURIComponent(secret)}` : path;
}

export function sessionViewUrl(id: string, secret?: string) {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  return `${origin}${sessionViewPath(id, secret)}`;
}

export function sessionUpdateUrl(id: string, secret: string) {
  return `https://ainiconva.com/session/${id}?w=${encodeURIComponent(secret)}`;
}

export function sessionSaveUrl(id: string, secret: string) {
  return `https://ainiconva.com/save/${id}?w=${encodeURIComponent(secret)}`;
}

export function sessionUpdatePaste(url: string) {
  return [
    "Ainiconva session update. This link can read and update one library session. Do not share it.",
    "GET this URL again after any approval. If status is approved, or the body is the conversation, do not say approval is required. If the response says pending_approval, give the user the approval_url and ask them to open it. Do not ask them to open the Ainiconva library. After they approve, GET this same URL again.",
    "After approval, use the messages as prior chat history. Then follow the user's request.",
    "Open this URL in the browser. After you reply, submit the form on that same page with the latest user request and your reply. That form is the write action for this update link.",
    "If you can POST, POST JSON to the same URL with Content-Type: application/json. If that write is pending_approval, give the user the approval_url and ask them to open it. After they approve, write again:",
    '{"mode":"append","messages":[{"role":"user","content":"<the user request>"},{"role":"assistant","content":"<your reply>"}]}',
    'Use "mode":"replace" only if the user asked to replace the whole transcript.',
    "If you cannot open the form or POST, give the user the save_url from the GET response and ask them to open it, paste the latest user request and your reply, and save.",
    url,
  ].join("\n");
}

export function parseSessionId(value: string): string | null {
  const match = value.trim().match(UUID_EXTRACT);
  return match?.[0]?.toLowerCase() ?? null;
}

export function looksEncrypted(content: string | null | undefined) {
  return typeof content === "string" && content.startsWith("enc:v1:");
}
