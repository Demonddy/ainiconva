type CompleteResult = { redirectTo: string };

const inflight = new Map<string, Promise<string>>();

export function isExpiredOAuthStateMessage(message: string): boolean {
  return /invalid or expired state/i.test(message);
}

/**
 * Finish MCP OAuth once per state token. Survives React remounts (Strict Mode,
 * session refresh) so the one-time handshake is not consumed twice.
 */
export function completeMcpOAuth(stateToken: string, accessToken: string): Promise<string> {
  const existing = inflight.get(stateToken);
  if (existing) return existing;

  const run = (async () => {
    const response = await fetch("/oauth/complete-supabase", {
      method: "POST",
      credentials: "include",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ stateToken }),
    });
    const data = (await response.json()) as CompleteResult & {
      error?: string;
      error_description?: string;
    };
    if (!response.ok) {
      throw new Error(data.error_description || data.error || "Could not complete MCP connection.");
    }
    if (!data.redirectTo) {
      throw new Error("Could not complete MCP connection.");
    }
    return data.redirectTo;
  })();

  inflight.set(stateToken, run);
  void run.catch(() => {
    inflight.delete(stateToken);
  });
  return run;
}
