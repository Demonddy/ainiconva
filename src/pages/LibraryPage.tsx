import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MessageSquarePlus, Plus, Star, Upload } from "lucide-react";
import { CopySessionUrl } from "../components/CopySessionUrl";
import { parseSessionInput } from "../lib/format";
import { createSession, getSessionContext, importSessionFile, listSessions } from "../lib/sessions";
import type { SessionListRow } from "../lib/database.types";

export function LibraryPage() {
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [sessions, setSessions] = useState<SessionListRow[]>([]);
  const [query, setQuery] = useState("");
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function refresh() {
    const rows = await listSessions();
    setSessions(rows);
  }

  useEffect(() => {
    refresh().catch((err: unknown) => {
      setError(err instanceof Error ? err.message : "Could not load sessions");
    });
  }, []);

  const filtered = sessions.filter((s) => {
    const hay = `${s.title ?? ""} ${s.source_model ?? ""} ${s.source_platform ?? ""}`.toLowerCase();
    return hay.includes(query.toLowerCase());
  });

  async function onCreate(event: React.FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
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
    <div className="space-y-4">
      <form className="glass flex flex-col gap-3 rounded-3xl p-4 sm:flex-row" onSubmit={onCreate}>
        <input
          className="flex-1 rounded-2xl border border-white/20 bg-white/10 px-4 py-3 outline-none"
          placeholder="New session title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <div className="flex gap-2">
          <button className="glass-strong flex items-center gap-2 rounded-full px-4 py-3 text-sm" disabled={busy} type="submit">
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
      </form>

      <input
        className="glass w-full rounded-full px-4 py-3 outline-none"
        placeholder="Search your cloud sessions"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      {error ? <p className="text-sm text-rose-200">{error}</p> : null}
      {notice ? <p className="text-sm text-emerald-200">{notice}</p> : null}

      <div className="grid gap-3 sm:grid-cols-2">
        {filtered.map((session) => (
          <div key={session.id ?? session.slug} className="glass rounded-3xl p-4 transition hover:bg-white/10">
            <Link to={`/chat/${session.id}`} className="block">
              <div className="mb-2 flex items-start justify-between gap-3">
                <h2 className="text-lg font-medium">{session.title}</h2>
                {session.kept ? <Star className="h-4 w-4 fill-amber-200 text-amber-200" /> : null}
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
              <div className="mt-3">
                <CopySessionUrl
                  id={session.id}
                  hint={false}
                  variant="compact"
                  showOpenChat
                  openChatClassName="ml-auto"
                >
                <button
                  className="glass rounded-full px-3 py-2 text-xs"
                  type="button"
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
                  <MessageSquarePlus className="mr-1 inline h-3.5 w-3.5" />
                  Add to AI context
                </button>
                </CopySessionUrl>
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
  );
}
