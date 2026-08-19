import { supabase } from "./supabase";
import { listAccessTokens, listSessions, requireUserId } from "./sessions";
import type { ProfileRow } from "./database.types";
import { isAppLocale } from "../i18n/locales";

export const PREFERRED_CLIENTS = [
  { id: "cursor", label: "Cursor" },
  { id: "claude", label: "Claude" },
  { id: "chatgpt", label: "ChatGPT" },
  { id: "local", label: "Local LLM" },
  { id: "other", label: "Other" },
] as const;

export type PreferredClient = (typeof PREFERRED_CLIENTS)[number]["id"];

export type ProfileDraft = {
  display_name: string;
  headline: string;
  bio: string;
  organization: string;
  preferred_client: PreferredClient;
  preferred_model: string;
};

export type ProfileStats = {
  sessions: number;
  kept: number;
  messages: number;
  tokens: number;
};

function asClient(value: string | null | undefined): PreferredClient {
  return PREFERRED_CLIENTS.some((c) => c.id === value) ? (value as PreferredClient) : "cursor";
}

export function profileInitials(name: string, email?: string | null) {
  const source = name.trim() || email?.split("@")[0] || "A";
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  const letters = (parts[0]?.[0] ?? "A") + (parts[1]?.[0] ?? parts[0]?.[1] ?? "");
  return letters.toUpperCase().slice(0, 2);
}

export function preferredClientLabel(id: string, t?: (key: string) => string) {
  if (t) return t(`profile.clients.${id}`);
  return PREFERRED_CLIENTS.find((c) => c.id === id)?.label ?? "Cursor";
}

export async function getProfile(): Promise<ProfileRow> {
  const userId = await requireUserId();
  const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
  if (error) throw error;
  if (data) return withProfileDefaults(data);

  const { data: auth } = await supabase.auth.getUser();
  const fallback = auth.user?.email?.split("@")[0] ?? "user";
  const { data: created, error: insertError } = await supabase
    .from("profiles")
    .insert({ id: userId, display_name: fallback })
    .select("*")
    .single();
  if (insertError) {
    const { data: retry, error: retryError } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single();
    if (retryError) throw retryError;
    return withProfileDefaults(retry);
  }
  return withProfileDefaults(created);
}

function withProfileDefaults(row: ProfileRow): ProfileRow {
  return {
    ...row,
    preferred_client: asClient(row.preferred_client),
    locale: isAppLocale(row.locale) ? row.locale : "en",
  };
}

export async function updateProfileLocale(locale: string): Promise<void> {
  if (!isAppLocale(locale)) return;
  const userId = await requireUserId();
  const { error } = await supabase.from("profiles").update({ locale }).eq("id", userId);
  if (error) throw error;
}

export async function updateProfile(draft: ProfileDraft): Promise<ProfileRow> {
  const userId = await requireUserId();
  const { data, error } = await supabase
    .from("profiles")
    .update({
      display_name: draft.display_name.trim().slice(0, 80),
      headline: draft.headline.trim().slice(0, 120),
      bio: draft.bio.trim().slice(0, 500),
      organization: draft.organization.trim().slice(0, 80),
      preferred_client: asClient(draft.preferred_client),
      preferred_model: draft.preferred_model.trim().slice(0, 80),
    })
    .eq("id", userId)
    .select("*")
    .single();
  if (error) throw error;
  return withProfileDefaults(data);
}

export async function getProfileStats(): Promise<ProfileStats> {
  const [sessions, tokens] = await Promise.all([listSessions(), listAccessTokens()]);
  return {
    sessions: sessions.length,
    kept: sessions.filter((s) => s.kept || s.status === "kept").length,
    messages: sessions.reduce((sum, s) => sum + (s.message_count ?? 0), 0),
    tokens: tokens.filter((t) => !t.revoked_at).length,
  };
}
