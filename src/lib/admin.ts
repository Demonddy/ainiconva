import { supabase } from "./supabase";

export type AdminGate = {
  is_admin: boolean;
  can_bootstrap: boolean;
};

export type AdminOverview = {
  generated_at: string;
  accounts: { total: number; last_7d: number; blocked: number; operators: number };
  sessions: {
    total: number;
    last_7d: number;
    active: number;
    kept: number;
    archived: number;
    shared: number;
  };
  messages: { total: number };
  tokens: { active: number; revoked: number; used_7d: number };
  keeps: number;
  encryption: { master_key_present: boolean; user_keys: number };
  platforms: { platform: string; count: number }[];
  daily: { day: string; accounts: number; sessions: number }[];
};

export type AdminUserRow = {
  id: string;
  email: string | null;
  created_at: string;
  last_sign_in_at: string | null;
  email_confirmed: boolean;
  display_name: string;
  organization: string;
  preferred_client: string;
  blocked: boolean;
  block_reason: string;
  is_operator: boolean;
  session_count: number;
  message_count: number;
  token_count: number;
};

export type AdminSessionRow = {
  id: string;
  user_id: string;
  email: string | null;
  display_name: string;
  slug: string;
  title: string;
  status: string;
  source_platform: string;
  source_model: string | null;
  created_at: string;
  updated_at: string;
  has_share: boolean;
  message_count: number;
  kept: boolean;
};

export type AdminTokenRow = {
  id: string;
  user_id: string;
  email: string | null;
  name: string;
  token_prefix: string;
  last_used_at: string | null;
  revoked_at: string | null;
  created_at: string;
};

export type AdminHealth = {
  encryption: { master_key_present: boolean; user_keys: number; accounts: number };
  rate_limits: { bucket: string; hit_count: number; window_start: string }[];
};

export type AdminAuditRow = {
  id: string;
  actor_id: string | null;
  actor_email: string | null;
  action: string;
  target_type: string;
  target_id: string | null;
  detail: Record<string, unknown>;
  created_at: string;
};

export type AdminOperatorRow = {
  user_id: string;
  email: string | null;
  display_name: string;
  created_at: string;
};

export type AdminPage<T> = { total: number; items: T[] };

async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn as never, args as never);
  if (error) throw error;
  return data as T;
}

export async function fetchAdminGate(): Promise<AdminGate> {
  const data = await rpc<AdminGate>("admin_gate");
  return {
    is_admin: Boolean(data?.is_admin),
    can_bootstrap: Boolean(data?.can_bootstrap),
  };
}

export async function bootstrapAdmin(): Promise<void> {
  await rpc("admin_bootstrap");
}

export async function fetchAdminOverview(): Promise<AdminOverview> {
  return rpc<AdminOverview>("admin_overview");
}

export async function fetchAdminUsers(query: string, offset = 0, limit = 40): Promise<AdminPage<AdminUserRow>> {
  return rpc<AdminPage<AdminUserRow>>("admin_list_users", {
    p_query: query,
    p_limit: limit,
    p_offset: offset,
  });
}

export async function fetchAdminSessions(query: string, offset = 0, limit = 40): Promise<AdminPage<AdminSessionRow>> {
  return rpc<AdminPage<AdminSessionRow>>("admin_list_sessions", {
    p_query: query,
    p_limit: limit,
    p_offset: offset,
  });
}

export async function fetchAdminTokens(query: string, offset = 0, limit = 40): Promise<AdminPage<AdminTokenRow>> {
  return rpc<AdminPage<AdminTokenRow>>("admin_list_tokens", {
    p_query: query,
    p_limit: limit,
    p_offset: offset,
  });
}

export async function fetchAdminHealth(): Promise<AdminHealth> {
  return rpc<AdminHealth>("admin_health");
}

export async function fetchAdminAudit(offset = 0, limit = 50): Promise<AdminPage<AdminAuditRow>> {
  return rpc<AdminPage<AdminAuditRow>>("admin_list_audit", { p_limit: limit, p_offset: offset });
}

export async function fetchAdminOperators(): Promise<AdminOperatorRow[]> {
  const data = await rpc<AdminOperatorRow[]>("admin_list_operators");
  return Array.isArray(data) ? data : [];
}

export async function setUserBlocked(userId: string, blocked: boolean, reason = ""): Promise<void> {
  await rpc("admin_set_user_blocked", { p_user_id: userId, p_blocked: blocked, p_reason: reason });
}

export async function revokeAdminToken(id: string): Promise<void> {
  await rpc("admin_revoke_token", { p_id: id });
}

export async function revokeAdminShare(id: string): Promise<void> {
  await rpc("admin_revoke_share", { p_id: id });
}

export async function setAdminSessionStatus(id: string, status: "active" | "archived"): Promise<void> {
  await rpc("admin_set_session_status", { p_id: id, p_status: status });
}

export async function grantOperator(email: string): Promise<void> {
  await rpc("admin_grant_operator", { p_email: email.trim() });
}

export async function revokeOperator(userId: string): Promise<void> {
  await rpc("admin_revoke_operator", { p_user_id: userId });
}

export function formatAdminDate(value: string | null | undefined, locale = "en"): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export function formatAdminCount(value: number | null | undefined): string {
  return new Intl.NumberFormat().format(value ?? 0);
}

export function shortId(id: string): string {
  return id.replace(/-/g, "").slice(0, 8);
}
