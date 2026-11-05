import { supabase } from "./supabase";
import {
  assertAttachableFile,
  downloadFileName,
  looksLikeImageBytes,
  MAX_FILES_PER_MESSAGE,
  MAX_FILES_PER_SESSION,
  sanitizeFilename,
  SESSION_FILES_BUCKET,
  type SessionFileRef,
} from "./sessionLimits";
import type { SessionMessage } from "./format";
import i18n from "../i18n";

async function requireUserId() {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new Error(i18n.t("errors.signInRequired"));
  return data.user.id;
}

export async function listSessionFiles(sessionId: string): Promise<SessionFileRef[]> {
  const { data, error } = await supabase
    .from("session_files")
    .select("id, name, mime, byte_size, storage_path, message_seq")
    .eq("session_id", sessionId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  const rows = (data ?? []) as SessionFileRef[];
  const signed = await Promise.all(
    rows.map(async (row) => {
      if (!row.storage_path) return row;
      const download = downloadFileName(row.name, row.mime);
      const { data: urlData } = await supabase.storage
        .from(SESSION_FILES_BUCKET)
        .createSignedUrl(row.storage_path, 60 * 60, download ? { download } : undefined);
      return { ...row, url: urlData?.signedUrl };
    }),
  );
  return signed;
}

export async function uploadSessionFiles(
  sessionId: string,
  files: File[],
  messageSeq: number | null,
): Promise<SessionFileRef[]> {
  if (!files.length) return [];
  if (files.length > MAX_FILES_PER_MESSAGE) {
    throw new Error(i18n.t("errors.tooManyFiles"));
  }
  const userId = await requireUserId();
  const existing = await supabase
    .from("session_files")
    .select("id", { count: "exact", head: true })
    .eq("session_id", sessionId);
  if ((existing.count ?? 0) + files.length > MAX_FILES_PER_SESSION) {
    throw new Error(i18n.t("errors.tooManyFiles"));
  }

  const uploaded: SessionFileRef[] = [];
  for (const file of files) {
    let mime: string;
    try {
      mime = assertAttachableFile(file);
    } catch (err) {
      throw new Error(mapFileError(err));
    }
    const header = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    if (!looksLikeImageBytes(header, mime)) {
      throw new Error(i18n.t("errors.fileTypeBlocked"));
    }
    const id = crypto.randomUUID();
    const name = sanitizeFilename(file.name);
    const storage_path = `${userId}/${sessionId}/${id}/${name}`;
    const { error: upError } = await supabase.storage.from(SESSION_FILES_BUCKET).upload(storage_path, file, {
      contentType: mime,
      upsert: false,
    });
    if (upError) throw upError;
    const { data, error } = await supabase
      .from("session_files")
      .insert({
        id,
        session_id: sessionId,
        user_id: userId,
        message_seq: messageSeq,
        name,
        mime,
        byte_size: file.size,
        storage_path,
      })
      .select("id, name, mime, byte_size, storage_path, message_seq")
      .single();
    if (error) {
      await supabase.storage.from(SESSION_FILES_BUCKET).remove([storage_path]).catch(() => undefined);
      throw error;
    }
    const download = downloadFileName(name, mime);
    const { data: urlData } = await supabase.storage
      .from(SESSION_FILES_BUCKET)
      .createSignedUrl(storage_path, 60 * 60, download ? { download } : undefined);
    uploaded.push({ ...(data as SessionFileRef), url: urlData?.signedUrl });
  }
  return uploaded;
}

export async function removeSessionStorage(sessionId: string, userId: string): Promise<void> {
  const { data } = await supabase.from("session_files").select("storage_path").eq("session_id", sessionId);
  const paths = (data ?? []).map((row) => row.storage_path).filter((path): path is string => Boolean(path));
  if (paths.length) {
    await supabase.storage.from(SESSION_FILES_BUCKET).remove(paths).catch(() => undefined);
  }
  const prefix = `${userId}/${sessionId}`;
  const listed = await supabase.storage.from(SESSION_FILES_BUCKET).list(prefix);
  if (listed.data?.length) {
    await supabase.storage
      .from(SESSION_FILES_BUCKET)
      .remove(listed.data.map((item) => `${prefix}/${item.name}`))
      .catch(() => undefined);
  }
}

function mapFileError(err: unknown): string {
  const code = err instanceof Error ? err.message : "";
  if (code === "too-large") return i18n.t("errors.fileTooLarge");
  if (code === "blocked" || code === "type") return i18n.t("errors.fileTypeBlocked");
  if (code === "empty") return i18n.t("errors.fileEmpty");
  return i18n.t("errors.fileUploadFailed");
}

export function mergeFilesOntoMessages(
  messages: SessionMessage[],
  files: SessionFileRef[],
): { messages: SessionMessage[]; looseFiles: SessionFileRef[] } {
  const bySeq = new Map<number, SessionFileRef[]>();
  const looseFiles: SessionFileRef[] = [];
  for (const file of files) {
    if (typeof file.message_seq === "number") {
      const list = bySeq.get(file.message_seq) ?? [];
      list.push(file);
      bySeq.set(file.message_seq, list);
    } else {
      looseFiles.push(file);
    }
  }
  return {
    messages: messages.map((message, index) => ({
      ...message,
      attachments: [...(message.attachments ?? []), ...(bySeq.get(index) ?? [])],
    })),
    looseFiles,
  };
}
