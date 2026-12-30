import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowDownToLine, CloudUpload, Link2, MessageSquarePlus, RefreshCcw, Star, Trash2 } from "lucide-react";
import { ChatTranscript } from "../components/ChatTranscript";
import { CopySessionUrl } from "../components/CopySessionUrl";
import {
  downloadBlob,
  serializeSessionFile,
  sessionToContextPrompt,
  sessionToHtml,
  toOpenAiMessages,
  type SessionMessage,
} from "../lib/format";
import {
  deleteSession,
  getSession,
  replaceMessages,
  toSessionFile,
  toggleKeep,
  updateSessionMeta,
} from "../lib/sessions";
import { mergeFilesOntoMessages, uploadSessionFiles } from "../lib/sessionFiles";
import { SESSION_FILE_ACCEPT, type SessionFileRef } from "../lib/sessionLimits";
import { sessionUpdatePaste, sessionUpdateUrl } from "../lib/sessionUrl";
import { supabase } from "../lib/supabase";
import type { SessionRow } from "../lib/database.types";
import { ChatSkeleton } from "../components/Skeleton";

export function SessionPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState<SessionRow | null>(null);
  const [messages, setMessages] = useState<SessionMessage[]>([]);
  const [kept, setKept] = useState(false);
  const [title, setTitle] = useState("");
  const [model, setModel] = useState("");
  const [draftRole, setDraftRole] = useState<"user" | "assistant">("user");
  const [draft, setDraft] = useState("");
  const [draftFiles, setDraftFiles] = useState<File[]>([]);
  const [looseFiles, setLooseFiles] = useState<SessionFileRef[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function pull() {
    if (!id) return;
    const data = await getSession(id);
    setSession(data.session);
    setTitle(data.session.title);
    setModel(data.session.source_model ?? "");
    setKept(data.session.status === "kept");
    const mapped = data.messages.map((m) => ({
      role: m.role as SessionMessage["role"],
      content: m.content,
      model: m.model ?? undefined,
      created_at: m.created_at,
    }));
    const merged = mergeFilesOntoMessages(mapped, data.files);
    setMessages(merged.messages);
    setLooseFiles(merged.looseFiles);
  }

  useEffect(() => {
    pull().catch((err: unknown) => {
      setError(err instanceof Error ? err.message : "Could not pull session");
    });
  }, [id]);

  async function push() {
    if (!id || !session) return;
    setBusy(true);
    setError(null);
    try {
      await updateSessionMeta(id, {
        title: title.trim() || session.title,
        source_model: model.trim() || null,
      });
      await replaceMessages(id, messages);
      setNotice("Pushed to cloud");
      await pull();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Push failed");
    } finally {
      setBusy(false);
    }
  }

  async function addDraft() {
    const content = draft.trim();
    if (!content && !draftFiles.length) return;
    const nextMessages: SessionMessage[] = [
      ...messages,
      {
        role: draftRole,
        content: content || `Attached ${draftFiles.length} file${draftFiles.length === 1 ? "" : "s"}`,
        model: draftRole === "assistant" ? model || undefined : undefined,
        created_at: new Date().toISOString(),
      },
    ];
    setMessages(nextMessages);
    setDraft("");
    const pending = draftFiles;
    setDraftFiles([]);
    if (id && pending.length) {
      try {
        const uploaded = await uploadSessionFiles(id, pending, nextMessages.length - 1);
        setMessages((prev) =>
          prev.map((message, index) =>
            index === nextMessages.length - 1 ? { ...message, attachments: uploaded } : message,
          ),
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not attach files");
      }
    }
  }

  function exportFiles() {
    if (!session) return;
    const file = toSessionFile(
      { ...session, title: title.trim() || session.title, source_model: model || session.source_model },
      messages.map((m, seq) => ({
        id: `${seq}`,
        session_id: session.id,
        user_id: session.user_id,
        role: m.role,
        content: m.content,
        model: m.model ?? null,
        seq,
        created_at: m.created_at ?? new Date().toISOString(),
      })),
    );
    const base = (title.trim() || session.slug).replace(/[^\w-]+/g, "-");
    downloadBlob(`${base}.ainiconva.json`, serializeSessionFile(file), "application/json");
    downloadBlob(`${base}.ainiconva.html`, sessionToHtml(file), "text/html");
  }

  if (!session) {
    return error ? (
      <div className="glass rounded-3xl p-8 text-white/70">{error}</div>
    ) : (
      <ChatSkeleton />
    );
  }

  return (
    <div className="space-y-4">
      <div className="glass rounded-3xl p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            className="min-w-0 flex-1 rounded-2xl border border-white/20 bg-white/10 px-3 py-2.5 text-base outline-none sm:px-4 sm:py-3 sm:text-lg"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <input
            className="rounded-2xl border border-white/20 bg-white/10 px-3 py-2.5 outline-none sm:px-4 sm:py-3 lg:w-48"
            placeholder="Model"
            value={model}
            onChange={(e) => setModel(e.target.value)}
          />
        </div>
        <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <CopySessionUrl id={session.id} hint={false} />
          <button
            className="glass-strong rounded-full px-3 py-2 text-sm"
            type="button"
            onClick={async () => {
              const { data, error: rpcError } = await supabase.rpc("session_write_secret", { p_id: session.id });
              if (rpcError || typeof data !== "string" || !data) {
                setError(rpcError?.message ?? "Could not create an update link");
                return;
              }
              await navigator.clipboard.writeText(sessionUpdatePaste(sessionUpdateUrl(session.id, data)));
              setNotice("Copied update link. Paste it into an AI chat, then approve the request in this session.");
            }}
          >
            <Link2 className="mr-1 inline h-4 w-4" />
            Copy update link
          </button>
          <button className="glass-strong rounded-full px-3 py-2 text-sm" disabled={busy} onClick={() => void push()}>
            <CloudUpload className="mr-1 inline h-4 w-4" />
            Push
          </button>
          <button className="glass rounded-full px-3 py-2 text-sm" onClick={() => void pull()}>
            <RefreshCcw className="mr-1 inline h-4 w-4" />
            Pull
          </button>
          <button
            className="glass rounded-full px-3 py-2 text-sm"
            onClick={async () => {
              await toggleKeep(session.id, !kept);
              setKept(!kept);
            }}
          >
            <Star className={`mr-1 inline h-4 w-4 ${kept ? "fill-amber-200 text-amber-200" : ""}`} />
            Keep
          </button>
          <Link className="glass rounded-full px-3 py-2 text-sm" to={`/merge?left=${session.id}`}>
            Merge
          </Link>
          <button
            className="glass-strong rounded-full px-3 py-2 text-sm"
            type="button"
            onClick={async () => {
              const file = toSessionFile(
                { ...session, title: title.trim() || session.title, source_model: model || session.source_model },
                messages.map((m, seq) => ({
                  id: `${seq}`,
                  session_id: session.id,
                  user_id: session.user_id,
                  role: m.role,
                  content: m.content,
                  model: m.model ?? null,
                  seq,
                  created_at: m.created_at ?? new Date().toISOString(),
                })),
              );
              await navigator.clipboard.writeText(sessionToContextPrompt({ ...file, id: session.id }));
              setNotice("Copied for client AI. Paste it into Cursor, Claude, or ChatGPT to continue this session.");
            }}
          >
            <MessageSquarePlus className="mr-1 inline h-4 w-4" />
            Add to AI context
          </button>
          <button
            className="glass rounded-full px-3 py-2 text-sm"
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(JSON.stringify(toOpenAiMessages(messages), null, 2));
              setNotice("Copied OpenAI-style messages JSON.");
            }}
          >
            Copy JSON
          </button>
          <button className="glass rounded-full px-3 py-2 text-sm" onClick={exportFiles}>
            <ArrowDownToLine className="mr-1 inline h-4 w-4" />
            Export
          </button>
          <button
            className="glass rounded-full px-3 py-2 text-sm text-rose-100"
            onClick={async () => {
              if (!confirm("Delete this session from the cloud?")) return;
              await deleteSession(session.id);
              navigate("/library");
            }}
          >
            <Trash2 className="mr-1 inline h-4 w-4" />
            Delete
          </button>
        </div>
        {notice ? <p className="mt-3 text-sm text-emerald-200">{notice}</p> : null}
        {error ? <p className="mt-3 text-sm text-rose-200">{error}</p> : null}
        <p className="mt-3 text-xs text-white/55">
          Copy URL opens a chat view: your messages on the right, AI on the left.
        </p>
      </div>

      <ChatTranscript messages={messages} looseFiles={looseFiles} />

      <div className="glass rounded-3xl p-4">
        <div className="mb-2 flex gap-2 text-sm">
          <button
            className={`rounded-full px-3 py-1.5 ${draftRole === "user" ? "bg-sky-400/25" : "bg-white/10"}`}
            type="button"
            onClick={() => setDraftRole("user")}
          >
            You
          </button>
          <button
            className={`rounded-full px-3 py-1.5 ${draftRole === "assistant" ? "bg-violet-400/25" : "bg-white/10"}`}
            type="button"
            onClick={() => setDraftRole("assistant")}
          >
            AI
          </button>
        </div>
        <textarea
          className="min-h-28 w-full rounded-2xl border border-white/20 bg-white/10 px-3 py-3 outline-none"
          placeholder={draftRole === "user" ? "Write a prompt…" : "Paste the AI response…"}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <input
          className="mt-3 block w-full text-sm text-white/70"
          type="file"
          multiple
          accept={SESSION_FILE_ACCEPT}
          onChange={(e) => {
            setDraftFiles(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />
        {draftFiles.length ? (
          <p className="mt-2 text-xs text-white/55">{draftFiles.map((f) => f.name).join(", ")}</p>
        ) : null}
        <button className="glass-strong mt-3 rounded-full px-4 py-2 text-sm" type="button" onClick={() => void addDraft()}>
          Add to transcript
        </button>
      </div>
    </div>
  );
}
