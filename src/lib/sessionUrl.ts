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

export function parseSessionId(value: string): string | null {
  const match = value.trim().match(UUID_EXTRACT);
  return match?.[0]?.toLowerCase() ?? null;
}

export function looksEncrypted(content: string | null | undefined) {
  return typeof content === "string" && content.startsWith("enc:v1:");
}
