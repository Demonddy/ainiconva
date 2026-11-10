import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { GitMerge, Library, Plus, Search, Settings, Shield, Star, UserRound, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useIsOperator } from "../hooks/useIsOperator";
import { useCompactOnScroll } from "../hooks/useCompactOnScroll";
import { createSession, listSessions } from "../lib/sessions";
import type { SessionListRow } from "../lib/database.types";
import { displaySessionTitle } from "../i18n/displayTitle";

export function SessionHistorySidebar() {
  const { t } = useTranslation();
  const isOperator = useIsOperator();
  const location = useLocation();
  const navigate = useNavigate();
  const listRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const compact = useCompactOnScroll(listRef, 28, 8);
  const [sessions, setSessions] = useState<SessionListRow[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const navLinks = [
    { to: "/library", label: t("nav.library"), icon: Library },
    { to: "/merge", label: t("nav.merge"), icon: GitMerge },
    { to: "/profile", label: t("nav.profile"), icon: UserRound },
    { to: "/settings", label: t("nav.settings"), icon: Settings },
    ...(isOperator ? [{ to: "/admin", label: t("nav.admin"), icon: Shield }] : []),
  ];

  const activeMatch = location.pathname.match(/^\/(chat|session)\/([^/]+)/);
  const activeId = activeMatch?.[2];
  const collapsed = compact && !searchOpen;

  useEffect(() => {
    listSessions()
      .then(setSessions)
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : t("errors.couldNotLoadSessions"));
      });
  }, [location.pathname, t]);

  useEffect(() => {
    if (!compact) setSearchOpen(false);
  }, [compact]);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  async function onNewChat() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const session = await createSession({ title: t("session.newChat") });
      navigate(`/chat/${session.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("errors.couldNotCreateSession"));
    } finally {
      setBusy(false);
    }
  }

  const filtered = sessions.filter((session) =>
    (session.title ?? "").toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <aside className="glass glow-violet flex h-full min-h-0 w-full flex-col overflow-hidden rounded-3xl">
      <nav className="flex shrink-0 flex-col gap-0.5 border-b border-white/10 p-2">
        {navLinks.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              `flex items-center gap-2 rounded-xl px-3 py-2 text-sm ${
                isActive ? "btn-mint" : "text-white/65 hover:bg-white/10"
              }`
            }
          >
            <link.icon className="h-4 w-4" />
            {link.label}
          </NavLink>
        ))}
      </nav>

      <div className="shrink-0 border-b border-white/10 p-2">
        {collapsed ? (
          <div className="toolbar-rise flex w-full items-center justify-between px-0.5">
            <button
              type="button"
              className="btn-mint grid h-9 w-9 place-items-center rounded-xl disabled:opacity-60"
              disabled={busy}
              title={t("session.newSession")}
              onClick={() => void onNewChat()}
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              type="button"
              className="relative grid h-9 w-9 place-items-center rounded-2xl hover:bg-white/12"
              title={t("library.searchChats")}
              onClick={() => setSearchOpen(true)}
            >
              <Search className="h-4 w-4" />
              {query ? (
                <span className="absolute end-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-sky-300" />
              ) : null}
            </button>
          </div>
        ) : searchOpen && compact ? (
          <div className="toolbar-rise flex items-center gap-1 rounded-full border border-cyan-300/30 bg-black/30 px-2">
            <Search className="h-3.5 w-3.5 shrink-0 text-white/50" />
            <input
              ref={searchRef}
              className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none"
              placeholder={t("library.searchChats")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button
              type="button"
              className="grid h-7 w-7 place-items-center rounded-2xl hover:bg-white/12"
              title={t("common.closeSearch")}
              onClick={() => setSearchOpen(false)}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <button
              type="button"
              className="glass-strong flex w-full items-center justify-center gap-2 rounded-2xl px-3 py-2 text-sm disabled:opacity-60"
              disabled={busy}
              onClick={() => void onNewChat()}
            >
              <Plus className="h-4 w-4" />
              {t("session.newSession")}
            </button>
            <div className="flex items-center gap-2 rounded-full border border-cyan-300/30 bg-black/30 px-3">
              <Search className="h-3.5 w-3.5 shrink-0 text-white/45" />
              <input
                className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none"
                placeholder={t("library.searchChats")}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>
        )}
      </div>

      <div className="shrink-0 px-3 pt-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/45">
        {t("sidebar.chats")}
      </div>
      <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-2">
        {error ? <p className="px-2 py-2 text-xs text-rose-200">{error}</p> : null}
        <ul className="space-y-0.5">
          {filtered.map((session) => {
            if (!session.id) return null;
            const active = session.id === activeId;
            const label = displaySessionTitle(session.title, t);
            return (
              <li key={session.id}>
                <NavLink
                  to={`/chat/${session.id}`}
                  className={`block rounded-xl px-3 py-2 text-sm transition ${
                    active
                      ? "bg-emerald-400/15 text-white shadow-[inset_0_0_0_1px_rgba(52,211,153,0.5)]"
                      : "text-white/70 hover:bg-white/10"
                  }`}
                  title={label}
                >
                  <span className="flex items-start gap-2">
                    <span className="line-clamp-2 flex-1 leading-snug">{label}</span>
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
