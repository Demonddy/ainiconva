import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowDownToLine,
  ChevronLeft,
  CloudUpload,
  Copy,
  Ellipsis,
  FileJson,
  GitMerge,
  Link as LinkIcon,
  MessageSquarePlus,
  RefreshCcw,
  Star,
  Trash2,
} from "lucide-react";
import { ActionSheet, ActionSheetItem } from "../components/ActionSheet";
import { ChatTranscript } from "../components/ChatTranscript";
import { ChatComposer } from "../components/ChatComposer";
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
import { sessionViewUrl } from "../lib/sessionUrl";
import { supabase } from "../lib/supabase";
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
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const toastTimer = useRef<number | null>(null);

  function flash(message: string, kind: "ok" | "err" = "ok") {
    if (kind === "err") {
      setError(message);
      setNotice(null);
    } else {
      setNotice(message);
      setError(null);
    }
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => {
      setNotice(null);
      if (kind === "err") setError(null);
    }, 2800);
  }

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
      flash(err instanceof Error ? err.message : "Could not pull session", "err");
    });
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, [id]);

  useEffect(() => {
    function onPointer(event: MouseEvent) {
      if (window.matchMedia("(max-width: 767px)").matches) return;
      if (!moreRef.current?.contains(event.target as Node)) setMoreOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    return () => document.removeEventListener("mousedown", onPointer);
  }, []);

  async function saveTitle() {
    if (!id || !session) return;
    const next = title.trim() || session.title;
    if (next === session.title) return;
    try {
      await updateSessionMeta(id, { title: next });
      setSession({ ...session, title: next });
    } catch (err) {
      flash(err instanceof Error ? err.message : "Could not save title", "err");
    }
  }

  async function push() {
    if (!id || !session) return;
    setBusy(true);
    try {
      await updateSessionMeta(id, {
        title: title.trim() || session.title,
        source_model: model.trim() || null,
      });
      await replaceMessages(id, messages);
      flash("Pushed to cloud");
      await pull();
    } catch (err) {
      flash(err instanceof Error ? err.message : "Push failed", "err");
    } finally {
      setBusy(false);
    }
  }

  async function handleContinue(prompt: string, prefs: AiPreferences) {
    if (!id || !session) return;
    setContinuing(true);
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
    } catch (err) {
      flash(err instanceof Error ? err.message : "Could not continue chat", "err");
    } finally {
      setContinuing(false);
    }
  }

  function sessionFile() {
    if (!session) return null;
    return toSessionFile(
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
  }

  function exportFiles() {
    const file = sessionFile();
    if (!session || !file) return;
    const base = (title.trim() || session.slug).replace(/[^\w-]+/g, "-");
    downloadBlob(`${base}.ainiconva.json`, serializeSessionFile(file), "application/json");
    downloadBlob(`${base}.ainiconva.html`, sessionToHtml(file), "text/html");
  }

  async function copyContext() {
    const file = sessionFile();
    if (!session || !file) return;
    await navigator.clipboard.writeText(sessionToContextPrompt({ ...file, id: session.id }));
    flash("Copied for Cursor, Claude, or ChatGPT");
  }

  async function copyShareUrl() {
    if (!session) return;
    const { data, error: rpcError } = await supabase.rpc("session_share_secret", { p_id: session.id });
    if (rpcError || typeof data !== "string" || !data) {
      flash("Could not create a private share link", "err");
      return;
    }
    await navigator.clipboard.writeText(sessionViewUrl(session.id, data));
    flash("Copied private chat URL");
  }

  async function copyJson() {
    await navigator.clipboard.writeText(JSON.stringify(toOpenAiMessages(messages), null, 2));
    flash("Copied messages JSON");
  }

  if (!session) {
    return <div className="grid h-full place-items-center px-6 text-sm text-white/70">{error ?? "Pulling session…"}</div>;
  }

  const iconBtn =
    "grid h-11 w-11 place-items-center rounded-full text-white/85 transition hover:bg-white/12 disabled:opacity-50 md:h-9 md:w-9";

  const sheetActions = (
    <>
      <ActionSheetItem
        icon={LinkIcon}
        label="Copy URL"
        onClick={() => {
          setMoreOpen(false);
          void copyShareUrl();
        }}
      />
      <ActionSheetItem
        icon={RefreshCcw}
        label="Pull"
        onClick={() => {
          setMoreOpen(false);
          void pull().then(() => flash("Pulled from cloud"));
        }}
      />
      <ActionSheetItem
        icon={Star}
        label={kept ? "Remove keep" : "Keep"}
        onClick={async () => {
          await toggleKeep(session.id, !kept);
          setKept(!kept);
          setMoreOpen(false);
        }}
      />
      <ActionSheetItem
        icon={MessageSquarePlus}
        label="Add to AI context"
        onClick={() => {
          setMoreOpen(false);
          void copyContext();
        }}
      />
      <ActionSheetItem
        icon={GitMerge}
        label="Merge"
        onClick={() => {
          setMoreOpen(false);
          navigate(`/merge?left=${session.id}`);
        }}
      />
      <ActionSheetItem
        icon={FileJson}
        label="Copy JSON"
        onClick={() => {
          setMoreOpen(false);
          void copyJson();
        }}
      />
      <ActionSheetItem
        icon={ArrowDownToLine}
        label="Export"
        onClick={() => {
          exportFiles();
          setMoreOpen(false);
          flash("Exported JSON and HTML");
        }}
      />
      <ActionSheetItem
        icon={Trash2}
        label="Delete"
        danger
        onClick={async () => {
          if (!confirm("Delete this session from the cloud?")) return;
          await deleteSession(session.id);
          navigate("/library");
        }}
      />
    </>
  );

  return (
    <div className="relative flex h-full min-h-0 flex-col">
      <header className="safe-top shrink-0 border-b border-white/10">
        <div className="flex h-12 items-center gap-0.5 px-1 md:h-auto md:px-3 md:py-2">
        <button
          className={`${iconBtn} md:hidden`}
          type="button"
          aria-label="Back to library"
          onClick={() => navigate("/library")}
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
        <div className="min-w-0 flex-1">
          <input
            className="w-full bg-transparent px-1 py-1 text-[17px] font-semibold tracking-tight outline-none placeholder:text-white/35 md:text-base md:font-medium"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={() => void saveTitle()}
            aria-label="Session title"
          />
        </div>
        <input
          className="hidden w-[9.5rem] shrink-0 rounded-full bg-white/10 px-3 py-1.5 text-xs text-white/80 outline-none md:block"
          placeholder="Model"
          value={model}
          onChange={(e) => setModel(e.target.value)}
          aria-label="Source model"
        />
        <button className={`${iconBtn} hidden md:grid`} disabled={busy} title="Push" type="button" onClick={() => void push()}>
          <CloudUpload className="h-4 w-4" />
        </button>
        <button className={`${iconBtn} hidden md:grid`} title="Pull" type="button" onClick={() => void pull()}>
          <RefreshCcw className="h-4 w-4" />
        </button>
        <button
          className={`${iconBtn} hidden md:grid`}
          title="Keep"
          type="button"
          onClick={async () => {
            await toggleKeep(session.id, !kept);
            setKept(!kept);
          }}
        >
          <Star className={`h-4 w-4 ${kept ? "fill-amber-200 text-amber-200" : ""}`} />
        </button>
        <button className={`${iconBtn} md:hidden`} disabled={busy} title="Push" type="button" onClick={() => void push()}>
          <CloudUpload className="h-5 w-5" />
        </button>
        <div className="relative" ref={moreRef}>
          <button
            className={iconBtn}
            title="More"
            type="button"
            aria-haspopup="menu"
            aria-expanded={moreOpen}
            onClick={() => setMoreOpen((open) => !open)}
          >
            <Ellipsis className="h-5 w-5 md:h-4 md:w-4" />
          </button>
          {moreOpen ? (
            <div className="glass absolute right-0 z-20 mt-2 hidden w-52 overflow-hidden rounded-2xl p-1 text-sm md:block">
              <button
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 hover:bg-white/10"
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  void copyShareUrl();
                }}
              >
                <LinkIcon className="h-4 w-4" />
                Copy URL
              </button>
              <button
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 hover:bg-white/10"
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  void copyContext();
                }}
              >
                <MessageSquarePlus className="h-4 w-4" />
                Add to AI context
              </button>
              <Link
                className="flex items-center gap-2 rounded-xl px-3 py-2 hover:bg-white/10"
                to={`/merge?left=${session.id}`}
                onClick={() => setMoreOpen(false)}
              >
                <GitMerge className="h-4 w-4" />
                Merge
              </Link>
              <button
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 hover:bg-white/10"
                type="button"
                onClick={() => {
                  void copyJson();
                  setMoreOpen(false);
                }}
              >
                <Copy className="h-4 w-4" />
                Copy JSON
              </button>
              <button
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 hover:bg-white/10"
                type="button"
                onClick={() => {
                  exportFiles();
                  setMoreOpen(false);
                }}
              >
                <ArrowDownToLine className="h-4 w-4" />
                Export
              </button>
              <button
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-rose-100 hover:bg-white/10"
                type="button"
                onClick={async () => {
                  if (!confirm("Delete this session from the cloud?")) return;
                  await deleteSession(session.id);
                  navigate("/library");
                }}
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </button>
            </div>
          ) : null}
        </div>
        </div>
      </header>

      {(notice || error) && (
        <div
          className={`toast-in pointer-events-none absolute inset-x-3 top-[calc(env(safe-area-inset-top)+3.25rem)] z-10 rounded-2xl px-3 py-2 text-center text-xs md:top-14 ${
            error ? "bg-rose-500/20 text-rose-50" : "bg-emerald-500/20 text-emerald-50"
          }`}
        >
          {error ?? notice}
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3 md:px-4 md:py-4">
        <ChatTranscript messages={messages} />
      </div>

      <ChatComposer busy={continuing} onContinue={handleContinue} />

      <ActionSheet open={moreOpen} title="Session" onClose={() => setMoreOpen(false)}>
        {sheetActions}
      </ActionSheet>
    </div>
  );
}
