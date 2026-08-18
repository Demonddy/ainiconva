import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowDownToLine,
  CloudUpload,
  MessageSquarePlus,
  RefreshCcw,
  Star,
  Trash2,
} from "lucide-react";
import { ChatTranscript } from "../components/ChatTranscript";
import { ChatComposer } from "../components/ChatComposer";
import { CopySessionUrl } from "../components/CopySessionUrl";
import type { AiPreferences } from "../lib/aiPreferences";
import { continueChat } from "../lib/continueChat";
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
import type { SessionRow } from "../lib/database.types";

export function ChatPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState<SessionRow | null>(null);
  const [messages, setMessages] = useState<SessionMessage[]>([]);
  const [kept, setKept] = useState(false);
  const [title, setTitle] = useState("");
  const [model, setModel] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [continuing, setContinuing] = useState(false);

  async function pull() {
    if (!id) return;
    const data = await getSession(id);
    setSession(data.session);
    setTitle(data.session.title);
    setModel(data.session.source_model ?? "");
    setKept(data.session.status === "kept");
    setMessages(
      data.messages.map((m) => ({
        role: m.role as SessionMessage["role"],
        content: m.content,
        model: m.model ?? undefined,
        created_at: m.created_at,
      })),
    );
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

  async function handleContinue(prompt: string, prefs: AiPreferences) {
    if (!id || !session) return;
    setContinuing(true);
    setError(null);
    setNotice(null);
    try {
      const { user, assistant } = await continueChat({
        sessionId: id,
        prompt,
        prefs,
        messages,
      });
      const next = [...messages, user, assistant];
      setMessages(next);
      setModel(prefs.model);
      await updateSessionMeta(id, { source_model: prefs.model });
      await replaceMessages(id, next);
      setNotice("Continued with your model");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not continue chat");
    } finally {
      setContinuing(false);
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
    return <div className="p-8 text-white/70">{error ?? "Pulling session…"}</div>;
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 border-b border-white/10 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <input
            className="flex-1 rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-lg outline-none"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <input
            className="rounded-2xl border border-white/20 bg-white/10 px-4 py-3 outline-none lg:w-48"
            placeholder="Model"
            value={model}
            onChange={(e) => setModel(e.target.value)}
          />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <CopySessionUrl id={session.id} hint={false} showOpenChat={false} />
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
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        <ChatTranscript messages={messages} />
      </div>

      <ChatComposer busy={continuing} onContinue={handleContinue} />
    </div>
  );
}
