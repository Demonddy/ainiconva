export type ApiCall = (action: string, body?: Record<string, unknown>) => Promise<unknown>;

export function createApiClient(apiUrl: string, token: string): ApiCall {
  return async (action, body = {}) => {
    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ action, ...body }),
    });
    const json = (await response.json()) as unknown;
    if (!response.ok) {
      const rec = json && typeof json === "object" ? (json as { error?: string }) : {};
      throw new Error(rec.error || `HTTP ${response.status}`);
    }
    return json;
  };
}

export function textResult(data: unknown) {
  return {
    content: [{ type: "text" as const, text: typeof data === "string" ? data : JSON.stringify(data, null, 2) }],
  };
}
