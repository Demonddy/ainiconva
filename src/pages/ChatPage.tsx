import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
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
import { ChatSkeleton } from "../components/Skeleton";
import { useToast } from "../components/Toast";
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
import { mergeFilesOntoMessages, uploadSessionFiles } from "../lib/sessionFiles";
import type { SessionFileRef } from "../lib/sessionLimits";
import { sessionUpdatePaste, sessionUpdateUrl, sessionViewUrl } from "../lib/sessionUrl";
import { supabase } from "../lib/supabase";
import type { SessionRow } from "../lib/database.types";

export function ChatPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState<SessionRow | null>(null);
  const [messages, setMessages] = useState<SessionMessage[]>([]);
  const [looseFiles, setLooseFiles] = useState<SessionFileRef[]>([]);
  const [kept, setKept] = useState(false);
  const [title, setTitle] = useState("");
  const [model, setModel] = useState("");
  const [busy, setBusy] = useState(false);
  const [continuing, setContinuing] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [writeRequest, setWriteRequest] = useState<{ id: string; kind: string } | null>(null);
  const [writeBusy, setWriteBusy] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const { showSuccess, showError } = useToast();

  function flash(message: string, kind: "ok" | "err" = "ok", fallbackKey?: string) {
    if (kind === "err") showError(new Error(message), fallbackKey);
    else showSuccess(message);
  }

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
      showError(err, "errors.couldNotPullSession");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload when the session id changes
  }, [id]);

  useEffect(() => {
    function onPointer(event: MouseEvent) {
      if (window.matchMedia("(max-width: 767px)").matches) return;
      if (!moreRef.current?.contains(event.target as Node)) setMoreOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    return () => document.removeEventListener("mousedown", onPointer);
  }, []);

  useEffect(() => {
    if (!id) return;
    const sessionId = id;
    let cancelled = false;
    async function loadWriteRequest() {
      const { data } = await supabase
        .from("session_write_requests")
        .select("id, kind, status")
        .eq("session_id", sessionId)
        .eq("status", "pending")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (cancelled) return;
      setWriteRequest(data?.id ? { id: data.id, kind: data.kind } : null);
    }
    void loadWriteRequest();
    const timer = window.setInterval(() => void loadWriteRequest(), 4000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [id]);

  async function decideWriteRequest(approve: boolean) {
    if (!writeRequest) return;
    setWriteBusy(true);
    try {
      const { error } = await supabase.rpc("decide_session_write_request", {
        p_id: writeRequest.id,
        p_approve: approve,
      });
      if (error) throw error;
      setWriteRequest(null);
      flash(approve ? t("chat.writeApproved") : t("chat.writeDenied"));
    } catch (err) {
      showError(err, "errors.couldNotShare");
    } finally {
      setWriteBusy(false);
    }
  }

  async function saveTitle() {
    if (!id || !session) return;
    const next = title.trim() || session.title;
    if (next === session.title) return;
    try {
      await updateSessionMeta(id, { title: next });
      setSession({ ...session, title: next });
    } catch (err) {
      showError(err, "errors.couldNotSaveTitle");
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
      flash(t("chat.pushed"));
      await pull();
    } catch (err) {
      showError(err, "errors.pushFailed");
    } finally {
      setBusy(false);
    }
  }

  async function handleContinue(prompt: string, prefs: AiPreferences, files: File[] = []) {
    if (!id || !session) return;
    setContinuing(true);
    try {
      const text =
        prompt.trim() ||
        (files.length ? t("chat.attachedFiles", { count: files.length }) : "");
      if (!text && !files.length) return;
      const canGenerate = prefs.provider === "local" || Boolean(prefs.apiKey.trim());
      let next = messages;
      let userIndex = messages.length;
      if (canGenerate) {
        const { user, assistant } = await continueChat({
          sessionId: id,
          prompt: text,
          prefs,
          messages,
        });
        next = [...messages, user, assistant];
        userIndex = next.length - 2;
        setModel(prefs.model);
        await updateSessionMeta(id, { source_model: prefs.model });
      } else {
        next = [
          ...messages,
          { role: "user", content: text, created_at: new Date().toISOString() },
        ];
        userIndex = next.length - 1;
      }
      setMessages(next);
      await replaceMessages(id, next);
      if (files.length) {
        const uploaded = await uploadSessionFiles(id, files, userIndex);
        setMessages((prev) =>
          prev.map((message, index) => (index === userIndex ? { ...message, attachments: uploaded } : message)),
        );
      }
    } catch (err) {
      showError(err, "errors.couldNotContinueChat");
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
    flash(t("chat.copiedContext"));
  }

  async function copyShareUrl() {
    if (!session) return;
    const { data, error: rpcError } = await supabase.rpc("session_share_secret", { p_id: session.id });
    if (rpcError || typeof data !== "string" || !data) {
      showError(rpcError ?? new Error(t("errors.couldNotShare")), "errors.couldNotShare");
      return;
    }
    await navigator.clipboard.writeText(sessionViewUrl(session.id, data));
    flash(t("chat.copiedUrl"));
  }

  async function copyUpdateUrl() {
    if (!session) return;
    const { data, error: rpcError } = await supabase.rpc("session_write_secret", { p_id: session.id });
    if (rpcError || typeof data !== "string" || !data) {
      showError(rpcError ?? new Error(t("errors.couldNotShare")), "errors.couldNotShare");
      return;
    }
    await navigator.clipboard.writeText(sessionUpdatePaste(sessionUpdateUrl(session.id, data)));
    flash(t("chat.copiedUpdateUrl"));
  }

  async function copyJson() {
    await navigator.clipboard.writeText(JSON.stringify(toOpenAiMessages(messages), null, 2));
    flash(t("chat.copiedJson"));
  }

  if (!session) {
    return <ChatSkeleton label={t("chat.pulling")} />;
  }

  const iconBtn =
    "grid h-11 w-11 place-items-center rounded-2xl text-white/85 transition hover:bg-white/12 disabled:opacity-50 md:h-9 md:w-9";

  const sheetActions = (
    <>
      <ActionSheetItem
        icon={LinkIcon}
        label={t("chat.copyUrl")}
        onClick={() => {
          setMoreOpen(false);
          void copyShareUrl();
        }}
      />
      <ActionSheetItem
        icon={CloudUpload}
        label={t("chat.copyUpdateUrl")}
        onClick={() => {
          setMoreOpen(false);
          void copyUpdateUrl();
        }}
      />
      <ActionSheetItem
        icon={RefreshCcw}
        label={t("chat.pull")}
        onClick={() => {
          setMoreOpen(false);
          void pull().then(() => flash(t("chat.pulled")));
        }}
      />
      <ActionSheetItem
        icon={Star}
        label={kept ? t("chat.removeKeep") : t("chat.keep")}
        onClick={async () => {
          await toggleKeep(session.id, !kept);
          setKept(!kept);
          setMoreOpen(false);
        }}
      />
      <ActionSheetItem
        icon={MessageSquarePlus}
        label={t("chat.addToContext")}
        onClick={() => {
          setMoreOpen(false);
          void copyContext();
        }}
      />
      <ActionSheetItem
        icon={GitMerge}
        label={t("chat.merge")}
        onClick={() => {
          setMoreOpen(false);
          navigate(`/merge?left=${session.id}`);
        }}
      />
      <ActionSheetItem
        icon={FileJson}
        label={t("chat.copyJson")}
        onClick={() => {
          setMoreOpen(false);
          void copyJson();
        }}
      />
      <ActionSheetItem
        icon={ArrowDownToLine}
        label={t("chat.export")}
        onClick={() => {
          exportFiles();
          setMoreOpen(false);
          flash(t("chat.exported"));
        }}
      />
      <ActionSheetItem
        icon={Trash2}
        label={t("chat.delete")}
        danger
        onClick={async () => {
          if (!confirm(t("chat.deleteConfirm"))) return;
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
          aria-label={t("chat.backLibrary")}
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
            aria-label={t("chat.titleAria")}
          />
        </div>
        <input
          className="hidden w-[9.5rem] shrink-0 rounded-full bg-white/10 px-3 py-1.5 text-xs text-white/80 outline-none md:block"
          placeholder={t("chat.model")}
          value={model}
          onChange={(e) => setModel(e.target.value)}
          aria-label={t("chat.sourceModel")}
        />
        <button className={`${iconBtn} hidden md:grid`} disabled={busy} title={t("chat.push")} type="button" onClick={() => void push()}>
          <CloudUpload className="h-4 w-4" />
        </button>
        <button className={`${iconBtn} hidden md:grid`} title={t("chat.pull")} type="button" onClick={() => void pull()}>
          <RefreshCcw className="h-4 w-4" />
        </button>
        <button
          className={`${iconBtn} hidden md:grid`}
          title={t("chat.keep")}
          type="button"
          onClick={async () => {
            await toggleKeep(session.id, !kept);
            setKept(!kept);
          }}
        >
          <Star className={`h-4 w-4 ${kept ? "fill-amber-200 text-amber-200" : ""}`} />
        </button>
        <button className={`${iconBtn} md:hidden`} disabled={busy} title={t("chat.push")} type="button" onClick={() => void push()}>
          <CloudUpload className="h-5 w-5" />
        </button>
        <div className="relative" ref={moreRef}>
          <button
            className={iconBtn}
            title={t("chat.more")}
            type="button"
            aria-haspopup="menu"
            aria-expanded={moreOpen}
            onClick={() => setMoreOpen((open) => !open)}
          >
            <Ellipsis className="h-5 w-5 md:h-4 md:w-4" />
          </button>
          {moreOpen ? (
            <div className="glass absolute end-0 z-20 mt-2 hidden w-52 overflow-hidden rounded-2xl p-1 text-sm md:block">
              <button
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 hover:bg-white/10"
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  void copyShareUrl();
                }}
              >
                <LinkIcon className="h-4 w-4" />
                {t("chat.copyUrl")}
              </button>
              <button
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 hover:bg-white/10"
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  void copyUpdateUrl();
                }}
              >
                <CloudUpload className="h-4 w-4" />
                {t("chat.copyUpdateUrl")}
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
                {t("chat.addToContext")}
              </button>
              <Link
                className="flex items-center gap-2 rounded-xl px-3 py-2 hover:bg-white/10"
                to={`/merge?left=${session.id}`}
                onClick={() => setMoreOpen(false)}
              >
                <GitMerge className="h-4 w-4" />
                {t("chat.merge")}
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
                {t("chat.copyJson")}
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
                {t("chat.export")}
              </button>
              <button
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-rose-100 hover:bg-white/10"
                type="button"
                onClick={async () => {
                  if (!confirm(t("chat.deleteConfirm"))) return;
                  await deleteSession(session.id);
                  navigate("/library");
                }}
              >
                <Trash2 className="h-4 w-4" />
                {t("chat.delete")}
              </button>
            </div>
          ) : null}
        </div>
        </div>
      </header>

      {writeRequest ? (
        <div className="glass mx-3 mt-3 rounded-2xl px-3 py-3 text-sm text-white/90 md:mx-4">
          <p>{writeRequest.kind === "write" ? t("chat.writeRequestWrite") : t("chat.writeRequestRead")}</p>
          <div className="mt-3 flex gap-2">
            <button
              className="btn-mint rounded-full px-3 py-1.5 text-sm disabled:opacity-50"
              type="button"
              disabled={writeBusy}
              onClick={() => void decideWriteRequest(true)}
            >
              {t("chat.writeApprove")}
            </button>
            <button
              className="rounded-full px-3 py-1.5 text-sm text-white/80 hover:bg-white/10 disabled:opacity-50"
              type="button"
              disabled={writeBusy}
              onClick={() => void decideWriteRequest(false)}
            >
              {t("chat.writeDeny")}
            </button>
          </div>
        </div>
      ) : null}

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3 md:px-4 md:py-4">
        <ChatTranscript messages={messages} looseFiles={looseFiles} pending={continuing} />
      </div>

      <ChatComposer busy={continuing} onContinue={handleContinue} />

      <ActionSheet open={moreOpen} title={t("chat.sheetTitle")} onClose={() => setMoreOpen(false)}>
        {sheetActions}
      </ActionSheet>
    </div>
  );
}
