import { supabase } from "./supabase";
import {
  conversationMessages,
  slugify,
  type SessionFile,
  type SessionMessage,
  sessionToContextPrompt,
} from "./format";
import { looksEncrypted } from "./sessionUrl";
import type { AccessTokenRow, MessageRow, SessionListRow, SessionRow } from "./database.types";
import { isPlaceholderSessionTitle } from "../i18n/displayTitle";
import i18n from "../i18n";
import { listSessionFiles, removeSessionStorage, uploadSessionFiles } from "./sessionFiles";
import type { SessionFileRef } from "./sessionLimits";

export async function requireUserId(): Promise<string> {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new Error(i18n.t("errors.signInRequired"));
  return data.user.id;
}

function currentOpenSessionId() {
  if (typeof window === "undefined") return null;
  return window.location.pathname.match(/^\/(?:chat|session)\/([^/]+)/)?.[1] ?? null;
}

function isEmptyUntitledSession(row: SessionListRow) {
  return (row.message_count ?? 0) === 0 && isPlaceholderSessionTitle(row.title);
}

export async function listSessions(): Promise<SessionListRow[]> {
  const { data, error } = await supabase
    .from("session_list")
    .select("*")
    .order("updated_at", { ascending: false });
  if (error) throw error;
  const rows = data ?? [];
  const keepId = currentOpenSessionId();
  const staleIds = rows
    .filter((row) => row.id && row.id !== keepId && isEmptyUntitledSession(row))
    .map((row) => row.id!);
  if (!staleIds.length) return rows;

  const { error: deleteError } = await supabase.from("sessions").delete().in("id", staleIds);
  if (deleteError) throw deleteError;
  return rows.filter((row) => !row.id || !staleIds.includes(row.id));
}

export async function getSession(id: string): Promise<{
  session: SessionRow;
  messages: MessageRow[];
  files: SessionFileRef[];
}> {
  const { data: session, error: sessionError } = await supabase
    .from("sessions")
    .select("*")
    .eq("id", id)
    .single();
  if (sessionError) throw sessionError;

  const { data: messages, error: messageError } = await supabase
    .from("messages_decrypted")
    .select("*")
    .eq("session_id", id)
    .order("seq", { ascending: true });
  if (messageError) throw messageError;

  const userId = session.user_id;
  const rows: MessageRow[] = await Promise.all(
    (messages ?? []).map(async (row) => {
      const base: MessageRow = {
        id: row.id ?? "",
        session_id: row.session_id ?? id,
        user_id: row.user_id ?? userId,
        role: row.role ?? "assistant",
        content: row.content ?? "",
        model: row.model,
        seq: row.seq ?? 0,
        created_at: row.created_at ?? new Date().toISOString(),
      };
      if (!looksEncrypted(base.content) || !userId) return base;
      const { data } = await supabase.rpc("decrypt_message_content", {
        p_user_id: userId,
        p_content: base.content,
      });
      return typeof data === "string" ? { ...base, content: data } : base;
    }),
  );

  const files = await listSessionFiles(id).catch(() => [] as SessionFileRef[]);
  return { session, messages: rows, files };
}

export async function createSession(input: {
  title: string;
  source_platform?: string;
  source_model?: string;
  parent_id?: string | null;
  messages?: SessionMessage[];
}): Promise<SessionRow> {
  const userId = await requireUserId();
  const { data, error } = await supabase
    .from("sessions")
    .insert({
      user_id: userId,
      title: input.title.trim().slice(0, 200),
      slug: slugify(input.title),
      source_platform: input.source_platform?.slice(0, 40) || "ainiconva",
      source_model: input.source_model?.slice(0, 80) || null,
      parent_id: input.parent_id ?? null,
    })
    .select("*")
    .single();
  if (error) throw error;

  if (input.messages?.length) {
    await replaceMessages(data.id, input.messages);
  }
  return data;
}

export async function updateSessionMeta(
  id: string,
  patch: Partial<Pick<SessionRow, "title" | "source_platform" | "source_model" | "status" | "summary">>,
): Promise<void> {
  const { error } = await supabase.from("sessions").update(patch).eq("id", id);
  if (error) throw error;
}

export async function deleteSession(id: string): Promise<void> {
  const userId = await requireUserId().catch(() => null);
  if (userId) await removeSessionStorage(id, userId).catch(() => undefined);
  const { error } = await supabase.from("sessions").delete().eq("id", id);
  if (error) throw error;
}

export async function replaceMessages(sessionId: string, messages: SessionMessage[]): Promise<void> {
  const userId = await requireUserId();
  const turns = conversationMessages(messages);
  if (turns.length > 1000) throw new Error(i18n.t("errors.tooManyMessages"));

  const { error: delError } = await supabase.from("messages").delete().eq("session_id", sessionId);
  if (delError) throw delError;

  if (!turns.length) return;

  const rows = turns.map((m, seq) => ({
    session_id: sessionId,
    user_id: userId,
    role: m.role,
    content:
      m.content?.trim() ||
      (m.attachments?.length ? i18n.t("chat.attachedFiles", { count: m.attachments.length }) : ""),
    model: m.model ?? null,
    seq,
    created_at: m.created_at || new Date().toISOString(),
  }));

  const { error } = await supabase.from("messages").insert(rows);
  if (error) throw error;
}

export async function toggleKeep(sessionId: string, kept: boolean): Promise<void> {
  const userId = await requireUserId();
  if (kept) {
    const { error } = await supabase.from("keeps").insert({ user_id: userId, session_id: sessionId });
    if (error && error.code !== "23505") throw error;
    await updateSessionMeta(sessionId, { status: "kept" });
    return;
  }
  const { error } = await supabase.from("keeps").delete().eq("session_id", sessionId).eq("user_id", userId);
  if (error) throw error;
  await updateSessionMeta(sessionId, { status: "active" });
}

export async function mergeSessions(
  leftId: string,
  rightId: string,
  title: string,
): Promise<SessionRow> {
  const [left, right] = await Promise.all([getSession(leftId), getSession(rightId)]);
  const messages: SessionMessage[] = conversationMessages([
    ...left.messages.map((m) => ({
      role: m.role as SessionMessage["role"],
      content: m.content,
      model: m.model ?? undefined,
      created_at: m.created_at,
    })),
    ...right.messages.map((m) => ({
      role: m.role as SessionMessage["role"],
      content: m.content,
      model: m.model ?? undefined,
      created_at: m.created_at,
    })),
  ]);
  return createSession({
    title,
    source_platform: "ainiconva",
    source_model: left.session.source_model ?? right.session.source_model ?? undefined,
    parent_id: leftId,
    messages,
  });
}

export function toSessionFile(session: SessionRow, messages: MessageRow[]): SessionFile {
  return {
    format: "ainiconva/v1",
    title: session.title,
    source: {
      platform: session.source_platform,
      model: session.source_model ?? undefined,
    },
    messages: messages.map((m) => ({
      role: m.role as SessionMessage["role"],
      content: m.content,
      model: m.model ?? undefined,
      created_at: m.created_at,
    })),
  };
}

export async function getSessionContext(id: string): Promise<string> {
  const { session, messages } = await getSession(id);
  return sessionToContextPrompt({ ...toSessionFile(session, messages), id: session.id });
}

export async function importSessionFile(file: SessionFile): Promise<SessionRow> {
  return createSession({
    title: file.title,
    source_platform: file.source?.platform ?? "import",
    source_model: file.source?.model,
    messages: file.messages,
  });
}

export function isTranscriptImport(file: File): boolean {
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return (
    name.endsWith(".json") ||
    name.endsWith(".html") ||
    name.endsWith(".ainiconva.json") ||
    name.endsWith(".ainiconva.html") ||
    type.includes("json") ||
    type.includes("html")
  );
}

export async function importBinaryAsSession(file: File): Promise<SessionRow> {
  const title = file.name.replace(/\.[^.]+$/, "") || file.name;
  const session = await createSession({
    title,
    source_platform: "import",
    messages: [
      {
        role: "user",
        content: i18n.t("chat.attachedNamed", { name: file.name }),
      },
    ],
  });
  await uploadSessionFiles(session.id, [file], 0);
  return session;
}

export async function listAccessTokens(): Promise<AccessTokenRow[]> {
  const { data, error } = await supabase
    .from("access_tokens")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function createAccessToken(name: string): Promise<{ id: string; token: string; token_prefix: string }> {
  const { data, error } = await supabase.rpc("create_access_token", { p_name: name });
  if (error) throw error;
  const rec = data as { id: string; token: string; token_prefix: string } | null;
  if (!rec?.token) throw new Error(i18n.t("errors.tokenNotReturned"));
  return rec;
}

export async function revokeAccessToken(id: string): Promise<void> {
  const { error } = await supabase.rpc("revoke_access_token", { p_id: id });
  if (error) throw error;
}
