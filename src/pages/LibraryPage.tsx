import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronRight, CloudUpload, Link2, MessageSquarePlus, Plus, Search, Star, Upload, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { CopySessionUrl } from "../components/CopySessionUrl";
import { useToast } from "../components/Toast";
import { sessionUpdatePaste, sessionUpdateUrl } from "../lib/sessionUrl";
import { supabase } from "../lib/supabase";
import { parseSessionInput } from "../lib/format";
import {
  createSession,
  getSessionContext,
  importBinaryAsSession,
  importSessionFile,
  isTranscriptImport,
  listSessions,
} from "../lib/sessions";
import type { SessionListRow } from "../lib/database.types";
import { displaySessionTitle } from "../i18n/displayTitle";
import { LibrarySkeleton } from "../components/Skeleton";

const cardTones = [
  { glow: "glow-emerald", icon: "bg-emerald-400/15 text-emerald-300" },
  { glow: "glow-violet", icon: "bg-violet-400/15 text-violet-300" },
  { glow: "glow-cyan", icon: "bg-cyan-400/15 text-cyan-300" },
  { glow: "glow-amber", icon: "bg-amber-400/15 text-amber-300" },
] as const;

const keptTone = cardTones[3];
const iconButtonClass =
  "grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-black/30 text-white/80 hover:bg-white/10";

export function LibraryPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const [sessions, setSessions] = useState<SessionListRow[]>([]);
  const [query, setQuery] = useState("");
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [naming, setNaming] = useState(false);
  const [loading, setLoading] = useState(true);
  const { showError, showSuccess } = useToast();

  async function refresh() {
    try {
      const rows = await listSessions();
      setSessions(rows);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh().catch((err: unknown) => {
      showError(err, "errors.couldNotLoadSessions");
    });
  }, [showError, t]);

  useEffect(() => {
    if (naming) titleRef.current?.focus();
  }, [naming]);

  const filtered = sessions.filter((s) => {
    const hay = `${s.title ?? ""} ${s.source_model ?? ""} ${s.source_platform ?? ""}`.toLowerCase();
    return hay.includes(query.toLowerCase());
  });

  async function onCreate(event: React.FormEvent) {
    event.preventDefault();
    if (!title.trim()) {
      setNaming(true);
      return;
    }
    setBusy(true);
    try {
      const session = await createSession({ title: title.trim() });
      navigate(`/chat/${session.id}`);
    } catch (err) {
      showError(err, "errors.couldNotCreateSession");
    } finally {
      setBusy(false);
    }
  }

  async function onImport(file: File) {
    setBusy(true);
    try {
      if (!isTranscriptImport(file)) {
        const session = await importBinaryAsSession(file);
        navigate(`/chat/${session.id}`);
        return;
      }
      const raw = await file.text();
      const parsed = parseSessionInput(raw, file.name.replace(/\.[^.]+$/, ""));
      const session = await importSessionFile(parsed);
      navigate(`/chat/${session.id}`);
    } catch (err) {
      showError(err, "errors.importFailed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="sticky top-0 z-10 shrink-0 bg-[linear-gradient(180deg,rgba(5,8,20,0.92),rgba(5,8,20,0.55))] pb-3 pt-0.5 backdrop-blur-xl">
        {naming ? (
          <form className="toolbar-rise glow-card glow-cyan flex items-center gap-2 rounded-full p-1.5" onSubmit={onCreate}>
            <Plus className="ms-2 h-4 w-4 shrink-0 text-cyan-200" />
            <input
              ref={titleRef}
              className="min-w-0 flex-1 bg-transparent py-2 outline-none"
              placeholder={t("library.newTitle")}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <button className="btn-gradient rounded-full px-3 py-2 text-xs" disabled={busy} type="submit">
              {t("library.create")}
            </button>
            <button
              className="grid h-9 w-9 place-items-center rounded-full hover:bg-white/12"
              title={t("common.close")}
              type="button"
              onClick={() => setNaming(false)}
            >
              <X className="h-4 w-4" />
            </button>
          </form>
        ) : (
          <div className="glow-card glow-cyan flex items-center gap-1 rounded-full px-1.5 py-1.5">
            <button
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-white hover:bg-white/10"
              title={t("session.newSession")}
              type="button"
              onClick={() => setNaming(true)}
            >
              <Plus className="h-4 w-4" />
            </button>
            <Search className="h-4 w-4 shrink-0 text-white/45" />
            <input
              className="min-w-0 flex-1 bg-transparent py-2 outline-none"
              placeholder={t("library.searchCloud")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label={t("library.searchChats")}
            />
            <button
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-white hover:bg-white/10"
              title={t("library.import")}
              type="button"
              onClick={() => fileRef.current?.click()}
            >
              <Upload className="h-4 w-4" />
            </button>
          </div>
        )}
        <input
          ref={fileRef}
          className="hidden"
          type="file"
          accept=".html,.json,.ainiconva.html,.ainiconva.json,application/json,text/html,image/png,image/jpeg,image/webp,image/gif,image/*,.png,.jpg,.jpeg,.webp,.gif,.pdf,.zip,.txt,.md,.csv,.bin,.mp3,.wav,.m4a,.aac,.ogg,.opus,.webm,.flac,.amr,.3gp,audio/*"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void onImport(file);
            e.target.value = "";
          }}
        />
      </div>

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-4">
        {loading ? (
          <LibrarySkeleton />
        ) : filtered.length ? (
          <div className="grid gap-3">
            {filtered.map((session, index) => {
              const tone = session.kept ? keptTone : cardTones[index % cardTones.length];
              return (
                <div key={session.id ?? session.slug} className={`glow-card ${tone.glow} rounded-[28px] p-4`}>
                  <div className="flex items-start gap-3">
                    <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${tone.icon}`}>
                      {session.kept ? (
                        <Star className="h-5 w-5 fill-current" />
                      ) : (
                        <CloudUpload className="h-5 w-5" />
                      )}
                    </div>
                    <Link to={`/chat/${session.id}`} className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="line-clamp-2 text-lg font-medium leading-snug">
                          {displaySessionTitle(session.title, t)}
                        </h2>
                        <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-white/40" />
                      </div>
                      <p className="text-sm text-white/65">
                        {session.source_platform}
                        {session.source_model ? ` · ${session.source_model}` : ""} ·{" "}
                        {t("library.messageCount", { count: session.message_count ?? 0 })}
                      </p>
                      <p className="mt-1 text-xs text-white/45">
                        {t("library.updated", {
                          when: session.updated_at
                            ? new Date(session.updated_at).toLocaleString(i18n.language)
                            : "—",
                        })}
                      </p>
                    </Link>
                  </div>
                  {session.id ? (
                    <div className="mt-3 flex items-center gap-2 ps-[3.75rem]">
                      <CopySessionUrl id={session.id} hint={false} variant="icon" showOpenChat={false} />
                      <button
                        className={iconButtonClass}
                        type="button"
                        title={t("chat.copyUpdateUrl")}
                        onClick={async () => {
                          const sessionId = session.id;
                          if (!sessionId) return;
                          try {
                            const { data, error } = await supabase.rpc("session_write_secret", { p_id: sessionId });
                            if (error || typeof data !== "string" || !data) throw error ?? new Error(t("errors.couldNotShare"));
                            await navigator.clipboard.writeText(sessionUpdatePaste(sessionUpdateUrl(sessionId, data)));
                            showSuccess(t("chat.copiedUpdateUrl"));
                          } catch (err) {
                            showError(err, "errors.couldNotShare");
                          }
                        }}
                      >
                        <Link2 className="h-4 w-4" />
                      </button>
                      <button
                        className={iconButtonClass}
                        type="button"
                        title={t("library.addToContext")}
                        onClick={async () => {
                          try {
                            const context = await getSessionContext(session.id!);
                            await navigator.clipboard.writeText(context);
                            showSuccess(t("library.copiedContext"));
                          } catch (err) {
                            showError(err, "errors.couldNotCopyContext");
                          }
                        }}
                      >
                        <MessageSquarePlus className="h-4 w-4" />
                      </button>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex min-h-full flex-col items-center justify-center px-2 py-8 sm:px-4">
            <div className="glow-card glow-cyan w-full max-w-md rounded-[28px] px-6 py-10 text-center sm:py-12">
              <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-cyan-400/15 text-cyan-200">
                <MessageSquarePlus className="h-7 w-7" />
              </div>
              <h2 className="text-lg font-medium text-white">
                {sessions.length ? t("library.noResultsTitle") : t("library.emptyTitle")}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-white/60">
                {sessions.length ? t("library.noResultsHint") : t("library.emptyHint")}
              </p>
              <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
                {sessions.length ? (
                  <button className="btn-gradient rounded-full px-5 py-3 text-sm" type="button" onClick={() => setQuery("")}>
                    {t("library.clearSearch")}
                  </button>
                ) : (
                  <>
                    <button
                      className="btn-gradient flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm"
                      type="button"
                      onClick={() => setNaming(true)}
                    >
                      <Plus className="h-4 w-4" />
                      {t("library.pushNew")}
                    </button>
                    <button
                      className="flex items-center justify-center gap-2 rounded-full border border-white/15 bg-black/30 px-5 py-3 text-sm"
                      type="button"
                      onClick={() => fileRef.current?.click()}
                    >
                      <Upload className="h-4 w-4" />
                      {t("library.import")}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
