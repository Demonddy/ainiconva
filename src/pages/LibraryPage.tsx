import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MessageSquarePlus, Plus, Search, Star, Upload, X } from "lucide-react";
import { CopySessionUrl } from "../components/CopySessionUrl";
import { useCompactOnScroll } from "../hooks/useCompactOnScroll";
import { parseSessionInput } from "../lib/format";
import { createSession, getSessionContext, importSessionFile, listSessions } from "../lib/sessions";
import type { SessionListRow } from "../lib/database.types";

export function LibraryPage() {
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
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [openTool, setOpenTool] = useState<"search" | "new" | null>(null);

  async function refresh() {
    const rows = await listSessions();
    setSessions(rows);
  }

  useEffect(() => {
    refresh().catch((err: unknown) => {
      setError(err instanceof Error ? err.message : "Could not load sessions");
    });
  }, []);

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
    setError(null);
    try {
      const session = await createSession({ title: title.trim() });
      navigate(`/chat/${session.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create session");
    } finally {
      setBusy(false);
    }
  }

  async function onImport(file: File) {
    setBusy(true);
    setError(null);
    try {
      const raw = await file.text();
      const parsed = parseSessionInput(raw, file.name.replace(/\.[^.]+$/, ""));
      const session = await importSessionFile(parsed);
      navigate(`/chat/${session.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import failed");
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
          <div className="toolbar-rise flex w-full items-center justify-between px-1">
            <button
              className="glass grid h-11 w-11 place-items-center rounded-full text-white hover:bg-white/18"
              title="New session"
              type="button"
              onClick={() => setOpenTool("new")}
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              className="glass relative grid h-11 w-11 place-items-center rounded-full hover:bg-white/18"
              title="Search chats"
              type="button"
              onClick={() => setOpenTool("search")}
            >
              <Search className="h-4 w-4" />
              {query ? (
                <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-sky-300" />
              ) : null}
            </button>
            <button
              className="glass grid h-11 w-11 place-items-center rounded-full hover:bg-white/18"
              title="Import"
              type="button"
              onClick={() => fileRef.current?.click()}
            >
              <Upload className="h-4 w-4" />
            </button>
          </div>
        ) : openTool === "search" ? (
          <div className="toolbar-rise glass flex items-center gap-2 rounded-full px-2 py-1.5">
            <Search className="ml-2 h-4 w-4 shrink-0 text-white/55" />
            <input
              ref={searchRef}
              className="min-w-0 flex-1 bg-transparent py-2 outline-none"
              placeholder="Search chats"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button
              className="grid h-9 w-9 place-items-center rounded-full hover:bg-white/12"
              title="Close"
              type="button"
              onClick={() => setOpenTool(null)}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : openTool === "new" ? (
          <form className="toolbar-rise glass flex items-center gap-2 rounded-full p-1.5" onSubmit={onCreate}>
            <Plus className="ml-2 h-4 w-4 shrink-0 text-white/55" />
            <input
              ref={titleRef}
              className="min-w-0 flex-1 bg-transparent py-2 outline-none"
              placeholder="New session title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <button className="glass-strong rounded-full px-3 py-2 text-xs" disabled={busy} type="submit">
              Create
            </button>
            <button
              className="grid h-9 w-9 place-items-center rounded-full hover:bg-white/12"
              title="Close"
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
                placeholder="New session title"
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
                  Push new
                </button>
                <button
                  className="glass flex items-center gap-2 rounded-full px-4 py-3 text-sm"
                  type="button"
                  onClick={() => fileRef.current?.click()}
                >
                  <Upload className="h-4 w-4" />
                  Import
                </button>
              </div>
            </form>
            <div className="glass flex items-center gap-2 rounded-full px-4 py-1">
              <Search className="h-4 w-4 shrink-0 text-white/45" />
              <input
                className="w-full bg-transparent py-2.5 outline-none"
                placeholder="Search your cloud sessions"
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
          accept=".html,.json,.ainiconva.html,.ainiconva.json,application/json,text/html"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void onImport(file);
            e.target.value = "";
          }}
        />
      </div>

      {error ? <p className="mb-3 text-sm text-rose-200">{error}</p> : null}
      {notice ? <p className="mb-3 text-sm text-emerald-200">{notice}</p> : null}

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-4">
        <div className="grid gap-3 sm:grid-cols-2">
          {filtered.map((session) => (
            <div
              key={session.id ?? session.slug}
              className="glass rounded-3xl p-3.5 transition hover:-translate-y-0.5 hover:bg-white/10 sm:p-4"
            >
              <Link to={`/chat/${session.id}`} className="block">
                <div className="mb-2 flex items-start justify-between gap-3">
                  <h2 className="line-clamp-2 text-lg font-medium leading-snug">{session.title}</h2>
                  {session.kept ? <Star className="h-4 w-4 shrink-0 fill-amber-200 text-amber-200" /> : null}
                </div>
                <p className="text-sm text-white/65">
                  {session.source_platform}
                  {session.source_model ? ` · ${session.source_model}` : ""} · {session.message_count ?? 0} messages
                </p>
                <p className="mt-2 text-xs text-white/45">
                  Updated {session.updated_at ? new Date(session.updated_at).toLocaleString() : "—"}
                </p>
              </Link>
              {session.id ? (
                <div className="mt-2 flex items-center gap-1">
                  <CopySessionUrl id={session.id} hint={false} variant="icon" showOpenChat={false} />
                  <button
                    className="grid h-11 w-11 place-items-center rounded-full bg-white/10 hover:bg-white/16 md:h-9 md:w-9"
                    type="button"
                    title="Add to AI context"
                    onClick={async () => {
                      try {
                        const context = await getSessionContext(session.id!);
                        await navigator.clipboard.writeText(context);
                        setNotice("Copied. Paste into Cursor, Claude, or ChatGPT to add this session as context.");
                      } catch (err) {
                        setError(err instanceof Error ? err.message : "Could not copy context");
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

        {!filtered.length ? (
          <div className="glass rounded-3xl px-6 py-16 text-center text-white/65">
            No sessions yet. Push a new one or import a chat file.
          </div>
        ) : null}
      </div>
    </div>
  );
}
