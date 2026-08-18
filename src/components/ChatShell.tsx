import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { GitMerge, Library, LogOut, Settings } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { SessionHistorySidebar } from "./SessionHistorySidebar";
import { UserAvatar } from "./UserAvatar";

const mobileLinks = [
  { to: "/library", label: "Library", icon: Library },
  { to: "/merge", label: "Merge", icon: GitMerge },
  { to: "/settings", label: "Connect", icon: Settings },
];

export function ChatShell() {
  const { user, profile, signOut } = useAuth();
  const displayName = profile?.display_name?.trim() || user?.email?.split("@")[0] || "Profile";
  const navigate = useNavigate();
  const location = useLocation();
  const isChat = location.pathname.startsWith("/chat/");

  return (
    <div className="mx-auto flex h-dvh max-w-7xl flex-col overflow-hidden px-3 pb-24 pt-4 sm:px-6 sm:pb-4">
      <header className="glass mb-4 flex shrink-0 items-center justify-between rounded-3xl px-4 py-3">
        <button type="button" className="flex items-center gap-3" onClick={() => navigate("/library")}>
          <span className="grid h-9 w-9 place-items-center rounded-2xl bg-white/15 text-sm font-semibold">
            Ai
          </span>
          <span>
            <span className="block text-sm font-semibold tracking-tight">Ainiconva</span>
            <span className="block text-xs text-white/60">GitHub for AI chats</span>
          </span>
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="flex items-center gap-2 rounded-2xl px-1.5 py-1 hover:bg-white/10"
            onClick={() => navigate("/profile")}
          >
            <UserAvatar name={displayName} email={user?.email} size="sm" />
            <span className="hidden min-w-0 sm:block">
              <span className="block max-w-[160px] truncate text-left text-xs font-medium">
                {displayName}
              </span>
              <span className="block max-w-[160px] truncate text-left text-[11px] text-white/55">
                {profile?.headline || user?.email}
              </span>
            </span>
          </button>
          <button
            type="button"
            className="glass-strong rounded-full px-3 py-2 text-xs"
            onClick={async () => {
              await signOut();
              navigate("/");
            }}
          >
            <LogOut className="mr-1 inline h-3.5 w-3.5" />
            Sign out
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 gap-4 overflow-hidden">
        <div className="hidden h-full min-h-0 w-56 shrink-0 lg:w-60 md:flex">
          <SessionHistorySidebar />
        </div>
        <main
          className={
            isChat
              ? "glass min-h-0 min-w-0 flex-1 overflow-hidden rounded-3xl"
              : "min-h-0 min-w-0 flex-1 overflow-y-auto"
          }
        >
          <Outlet />
        </main>
      </div>

      <nav className="glass safe-bottom fixed inset-x-3 bottom-3 z-20 grid grid-cols-3 rounded-3xl p-1 md:hidden">
        {mobileLinks.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 rounded-2xl py-2 text-[11px] ${
                isActive ? "bg-white/16" : "text-white/65"
              }`
            }
          >
            <link.icon className="h-4 w-4" />
            {link.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
