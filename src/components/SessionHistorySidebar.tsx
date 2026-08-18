import { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { GitMerge, Library, Plus, Settings, Star, UserRound } from "lucide-react";
import { createSession, listSessions } from "../lib/sessions";
import type { SessionListRow } from "../lib/database.types";

const navLinks = [
  { to: "/library", label: "Library", icon: Library },
  { to: "/merge", label: "Merge", icon: GitMerge },
  { to: "/profile", label: "Profile", icon: UserRound },
  { to: "/settings", label: "Connect", icon: Settings },
];

export function SessionHistorySidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<SessionListRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const activeMatch = location.pathname.match(/^\/(chat|session)\/([^/]+)/);
  const activeId = activeMatch?.[2];

  useEffect(() => {
    listSessions()
      .then(setSessions)
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Could not load sessions");
      });
  }, [location.pathname]);

  async function onNewChat() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const session = await createSession({ title: "New chat" });
      navigate(`/chat/${session.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create session");
    } finally {
      setBusy(false);
    }
  }

  return (
    <aside className="glass flex h-full min-h-0 w-full flex-col overflow-hidden rounded-3xl">
      <nav className="flex shrink-0 flex-col gap-1 border-b border-white/10 p-2">
        {navLinks.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              `flex items-center gap-2 rounded-2xl px-3 py-2.5 text-sm ${
                isActive ? "bg-white/18 text-white" : "text-white/70 hover:bg-white/10"
              }`
            }
          >
            <link.icon className="h-4 w-4" />
            {link.label}
          </NavLink>
        ))}
      </nav>

      <div className="shrink-0 border-b border-white/10 px-3 py-3">
        <button
          type="button"
          className="glass-strong flex w-full items-center justify-center gap-2 rounded-2xl px-3 py-2 text-sm disabled:opacity-60"
          disabled={busy}
          onClick={() => void onNewChat()}
        >
          <Plus className="h-4 w-4" />
          New session
        </button>
      </div>

      <div className="shrink-0 px-3 pt-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/45">
        Chats
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-2">
        {error ? <p className="px-2 py-2 text-xs text-rose-200">{error}</p> : null}
        <ul className="space-y-0.5">
          {sessions.map((session) => {
            if (!session.id) return null;
            const active = session.id === activeId;
            return (
              <li key={session.id}>
                <NavLink
                  to={`/chat/${session.id}`}
                  className={`block rounded-2xl px-3 py-2.5 text-sm transition ${
                    active ? "bg-white/18 text-white" : "text-white/70 hover:bg-white/10"
                  }`}
                  title={session.title ?? "Untitled"}
                >
                  <span className="flex items-start gap-2">
                    <span className="line-clamp-2 flex-1 leading-snug">{session.title ?? "Untitled"}</span>
                    {session.kept ? (
                      <Star className="mt-0.5 h-3.5 w-3.5 shrink-0 fill-amber-200 text-amber-200" />
                    ) : null}
                  </span>
                </NavLink>
              </li>
            );
          })}
        </ul>
      </div>
    </aside>
  );
}
