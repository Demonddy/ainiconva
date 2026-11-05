import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MessageSquarePlus, Plus, Search, Star, Upload, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { CopySessionUrl } from "../components/CopySessionUrl";
import { useToast } from "../components/Toast";
import { useCompactOnScroll } from "../hooks/useCompactOnScroll";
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

export function LibraryPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const compact = useCompactOnScroll(scrollRef);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 767px)").matches : false,
  );
  const [sessions, setSessions] = useState<SessionListRow[]>([]);
  const [query, setQuery] = useState("");
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [openTool, setOpenTool] = useState<"search" | "new" | null>(null);
  const { showError, showSuccess } = useToast();

  async function refresh() {
    const rows = await listSessions();
    setSessions(rows);
  }

  useEffect(() => {
    refresh().catch((err: unknown) => {
      showError(err, "errors.couldNotLoadSessions");
    });
  }, [showError, t]);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const apply = () => setIsMobile(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  const collapsed = openTool === null && (isMobile || compact);

  useEffect(() => {
    if (!compact && !isMobile) setOpenTool(null);
  }, [compact, isMobile]);

  useEffect(() => {
    if (openTool === "search") searchRef.current?.focus();
    if (openTool === "new") titleRef.current?.focus();
  }, [openTool]);

  const filtered = sessions.filter((s) => {
    const hay = `${s.title ?? ""} ${s.source_model ?? ""} ${s.source_platform ?? ""}`.toLowerCase();
    return hay.includes(query.toLowerCase());
  });

  async function onCreate(event: React.FormEvent) {
    event.preventDefault();
    if (!title.trim()) {
      setOpenTool("new");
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
      <div
        className={`sticky top-0 z-10 shrink-0 bg-[linear-gradient(180deg,rgba(7,11,24,0.72),rgba(7,11,24,0.42))] pb-3 pt-0.5 backdrop-blur-xl transition-all duration-300 ${
          collapsed ? "px-0.5" : ""
        }`}
      >
        {collapsed ? (
          <div className="toolbar-rise glass flex w-full items-center justify-between rounded-3xl px-2 py-1.5">
            <button
              className="grid h-11 w-11 place-items-center rounded-2xl text-white hover:bg-white/18"
              title={t("session.newSession")}
              type="button"
              onClick={() => setOpenTool("new")}
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              className="relative grid h-11 w-11 place-items-center rounded-2xl hover:bg-white/18"
              title={t("library.searchChats")}
              type="button"
              onClick={() => setOpenTool("search")}
            >
              <Search className="h-4 w-4" />
              {query ? (
                <span className="absolute end-2 top-2 h-1.5 w-1.5 rounded-full bg-sky-300" />
              ) : null}
            </button>
            <button
              className="grid h-11 w-11 place-items-center rounded-2xl hover:bg-white/18"
              title={t("library.import")}
              type="button"
              onClick={() => fileRef.current?.click()}
            >
              <Upload className="h-4 w-4" />
            </button>
          </div>
        ) : openTool === "search" ? (
          <div className="toolbar-rise glass flex items-center gap-2 rounded-3xl px-2 py-1.5">
            <Search className="ms-2 h-4 w-4 shrink-0 text-white/55" />
            <input
              ref={searchRef}
              className="min-w-0 flex-1 bg-transparent py-2 outline-none"
              placeholder={t("library.searchChats")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button
              className="grid h-9 w-9 place-items-center rounded-2xl hover:bg-white/12"
              title={t("common.close")}
              type="button"
              onClick={() => setOpenTool(null)}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : openTool === "new" ? (
          <form className="toolbar-rise glass flex items-center gap-2 rounded-3xl p-1.5" onSubmit={onCreate}>
            <Plus className="ms-2 h-4 w-4 shrink-0 text-white/55" />
            <input
              ref={titleRef}
              className="min-w-0 flex-1 bg-transparent py-2 outline-none"
              placeholder={t("library.newTitle")}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <button className="glass-strong rounded-full px-3 py-2 text-xs" disabled={busy} type="submit">
              {t("library.create")}
            </button>
            <button
              className="grid h-9 w-9 place-items-center rounded-2xl hover:bg-white/12"
              title={t("common.close")}
              type="button"
              onClick={() => setOpenTool(null)}
            >
              <X className="h-4 w-4" />
            </button>
          </form>
        ) : (
          <div className="space-y-3">
            <form className="glass flex flex-col gap-3 rounded-3xl p-3 sm:flex-row sm:items-center" onSubmit={onCreate}>
              <input
                className="flex-1 rounded-2xl border border-white/20 bg-white/10 px-4 py-3 outline-none"
                placeholder={t("library.newTitle")}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <div className="flex gap-2">
                <button
                  className="glass-strong flex items-center gap-2 rounded-full px-4 py-3 text-sm"
                  disabled={busy}
                  type="submit"
                >
                  <Plus className="h-4 w-4" />
                  {t("library.pushNew")}
                </button>
                <button
                  className="glass flex items-center gap-2 rounded-full px-4 py-3 text-sm"
                  type="button"
                  onClick={() => fileRef.current?.click()}
                >
                  <Upload className="h-4 w-4" />
                  {t("library.import")}
                </button>
              </div>
            </form>
            <div className="glass flex items-center gap-2 rounded-3xl px-4 py-1">
              <Search className="h-4 w-4 shrink-0 text-white/45" />
              <input
                className="w-full bg-transparent py-2.5 outline-none"
                placeholder={t("library.searchCloud")}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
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
        {filtered.length ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {filtered.map((session) => (
              <div
                key={session.id ?? session.slug}
                className="glass rounded-3xl p-3.5 transition hover:-translate-y-0.5 hover:bg-white/10 sm:p-4"
              >
                <Link to={`/chat/${session.id}`} className="block">
                  <div className="mb-2 flex items-start justify-between gap-3">
                    <h2 className="line-clamp-2 text-lg font-medium leading-snug">
                      {displaySessionTitle(session.title, t)}
                    </h2>
                    {session.kept ? <Star className="h-4 w-4 shrink-0 fill-amber-200 text-amber-200" /> : null}
                  </div>
                  <p className="text-sm text-white/65">
                    {session.source_platform}
                    {session.source_model ? ` · ${session.source_model}` : ""} ·{" "}
                    {t("library.messageCount", { count: session.message_count ?? 0 })}
                  </p>
                  <p className="mt-2 text-xs text-white/45">
                    {t("library.updated", {
                      when: session.updated_at
                        ? new Date(session.updated_at).toLocaleString(i18n.language)
                        : "—",
                    })}
                  </p>
                </Link>
                {session.id ? (
                  <div className="mt-2 flex items-center gap-1">
                    <CopySessionUrl id={session.id} hint={false} variant="icon" showOpenChat={false} />
                    <button
                      className="grid h-11 w-11 place-items-center rounded-2xl bg-white/10 hover:bg-white/16 md:h-9 md:w-9"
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
            ))}
          </div>
        ) : (
          <div className="flex min-h-full flex-col items-center justify-center px-2 py-8 sm:px-4">
            <div className="glass w-full max-w-md rounded-3xl px-6 py-10 text-center sm:py-12">
              <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-sky-400/15 ring-1 ring-sky-200/20">
                <MessageSquarePlus className="h-7 w-7 text-sky-100" />
              </div>
              <h2 className="text-lg font-medium text-white">
                {sessions.length ? t("library.noResultsTitle") : t("library.emptyTitle")}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-white/60">
                {sessions.length ? t("library.noResultsHint") : t("library.emptyHint")}
              </p>
              <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
                {sessions.length ? (
                  <button
                    className="glass rounded-full px-5 py-3 text-sm"
                    type="button"
                    onClick={() => setQuery("")}
                  >
                    {t("library.clearSearch")}
                  </button>
                ) : (
                  <>
                    <button
                      className="glass-strong flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-medium"
                      type="button"
                      onClick={() => setOpenTool("new")}
                    >
                      <Plus className="h-4 w-4" />
                      {t("library.pushNew")}
                    </button>
                    <button
                      className="glass flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm"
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
