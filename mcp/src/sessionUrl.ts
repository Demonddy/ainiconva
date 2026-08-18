const UUID_EXTRACT =
  /[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/i;

export function sessionChatUrl(id: string): string {
  const base = (process.env.AINICONVA_URL ?? "").replace(/\/$/, "");
  return `${base}/session/${id}`;
}

export function sessionIdFromRef(value: string): string {
  const match = value.trim().match(UUID_EXTRACT);
  if (!match) throw new Error("session id or URL required");
  return match[0];
}
