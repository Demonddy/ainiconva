import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { publicEnv } from "./runtimeEnv";

const { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key } = publicEnv();

export const supabaseConfigured = Boolean(url && key);

export const supabase = createClient<Database>(
  url || "https://unconfigured.supabase.co",
  key || "unconfigured",
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  },
);
