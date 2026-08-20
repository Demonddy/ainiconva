/// <reference types="@cloudflare/workers-types" />

export interface WorkerEnv {
  ASSETS: Fetcher;
  MCP_OBJECT: DurableObjectNamespace;
  OAUTH_KV: KVNamespace;
  OAUTH_PROVIDER: import("@cloudflare/workers-oauth-provider").OAuthHelpers;
  VITE_SUPABASE_URL: string;
  VITE_SUPABASE_PUBLISHABLE_KEY: string;
  VITE_MCP_API_URL: string;
  /** 32+ char secret for signing OAuth approval cookies — set via `wrangler secret put COOKIE_ENCRYPTION_KEY` */
  COOKIE_ENCRYPTION_KEY: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface Env extends WorkerEnv {}
}

export {};
