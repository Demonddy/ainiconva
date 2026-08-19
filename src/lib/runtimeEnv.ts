export type PublicEnv = {
  VITE_SUPABASE_URL: string;
  VITE_SUPABASE_PUBLISHABLE_KEY: string;
  VITE_MCP_API_URL: string;
};

declare global {
  interface Window {
    __AINICONVA_ENV__?: Partial<PublicEnv>;
  }
}

export function publicEnv(): PublicEnv {
  const runtime = typeof window !== "undefined" ? window.__AINICONVA_ENV__ : undefined;
  return {
    VITE_SUPABASE_URL:
      import.meta.env.VITE_SUPABASE_URL || runtime?.VITE_SUPABASE_URL || "",
    VITE_SUPABASE_PUBLISHABLE_KEY:
      import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
      runtime?.VITE_SUPABASE_PUBLISHABLE_KEY ||
      "",
    VITE_MCP_API_URL:
      import.meta.env.VITE_MCP_API_URL || runtime?.VITE_MCP_API_URL || "",
  };
}

export async function loadRuntimeEnv(): Promise<void> {
  const baked = import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (baked) return;

  try {
    const res = await fetch("/runtime-config.json", { cache: "no-store" });
    if (!res.ok) return;
    window.__AINICONVA_ENV__ = (await res.json()) as Partial<PublicEnv>;
  } catch {
    // Worker vars missing or fetch blocked — App shows setup help.
  }
}
