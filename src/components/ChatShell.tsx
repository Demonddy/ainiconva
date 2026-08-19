import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { GitMerge, HeartHandshake, Library, LogOut, Settings } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { SessionHistorySidebar } from "./SessionHistorySidebar";
import { UserAvatar } from "./UserAvatar";

const mobileLinks = [
  { to: "/library", label: "Library", icon: Library },
  { to: "/merge", label: "Merge", icon: GitMerge },
  { to: "/settings", label: "Settings", icon: Settings },
];

export function ChatShell() {
  const { user, profile, signOut } = useAuth();
  const displayName = profile?.display_name?.trim() || user?.email?.split("@")[0] || "Profile";
  const navigate = useNavigate();
  const location = useLocation();
  const isChat = location.pathname.startsWith("/chat/");

  return (
    <div
      className={
        isChat
          ? "mx-auto flex h-dvh max-w-7xl flex-col overflow-hidden md:px-6 md:pb-4 md:pt-4"
          : "mx-auto flex h-dvh max-w-7xl flex-col overflow-hidden px-3 pb-[calc(3.75rem+env(safe-area-inset-bottom))] pt-[max(6px,env(safe-area-inset-top))] sm:px-6 md:pb-4 md:pt-4"
      }
    >
      <header
        className={
          isChat
            ? "mb-3 hidden shrink-0 items-center justify-between rounded-3xl px-3 py-2.5 md:flex md:glass"
            : "glass mb-2 flex h-12 shrink-0 items-center justify-between rounded-2xl px-2.5 sm:mb-3 sm:h-auto sm:rounded-3xl sm:px-4 sm:py-2.5"
        }
      >
        <button type="button" className="flex min-w-0 items-center gap-2.5" onClick={() => navigate("/library")}>
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-white/15 text-xs font-semibold sm:h-9 sm:w-9 sm:rounded-2xl sm:text-sm">
            Ai
          </span>
          <span className="min-w-0 text-left">
            <span className="block truncate text-sm font-semibold tracking-tight">Ainiconva</span>
            <span className="hidden text-xs text-white/60 sm:block">GitHub for AI chats</span>
          </span>
        </button>
        <div className="flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            className="hidden rounded-full px-3 py-2 text-xs sm:inline-flex sm:glass"
            onClick={() => navigate("/donate")}
            title="Donate"
          >
            <HeartHandshake className="inline h-3.5 w-3.5 sm:mr-1" />
            <span className="hidden sm:inline">Donate</span>
          </button>
          <button
            type="button"
            className="flex h-11 w-11 items-center justify-center rounded-2xl hover:bg-white/10 sm:h-auto sm:w-auto sm:gap-2 sm:px-1.5 sm:py-1"
            onClick={() => navigate("/profile")}
            aria-label="Profile"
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
            className="glass-strong hidden rounded-full px-3 py-2 text-xs md:inline-flex"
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
        <div className="hidden h-full min-h-0 w-56 shrink-0 md:flex lg:w-60">
          <SessionHistorySidebar />
        </div>
        <main
          className={
            isChat
              ? "min-h-0 min-w-0 flex-1 overflow-hidden md:glass md:rounded-3xl"
              : location.pathname === "/library"
                ? "min-h-0 min-w-0 flex-1 overflow-hidden"
                : "min-h-0 min-w-0 flex-1 overflow-y-auto"
          }
        >
          <Outlet />
        </main>
      </div>

      {isChat ? null : (
        <nav className="tab-bar glass fixed inset-x-0 bottom-0 z-20 grid grid-cols-3 border-t border-white/10 px-2 pt-1 md:hidden">
          {mobileLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-medium ${
                  isActive ? "text-white" : "text-white/55"
                }`
              }
            >
              <link.icon className="h-5 w-5" />
              {link.label}
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  );
}
