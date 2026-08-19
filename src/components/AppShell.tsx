import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { Library, GitMerge, Settings, LogOut } from "lucide-react";
import { useAuth } from "../hooks/useAuth";

const links = [
  { to: "/library", label: "Library", icon: Library },
  { to: "/merge", label: "Merge", icon: GitMerge },
  { to: "/settings", label: "Settings", icon: Settings },
];

const mobileLinks = [
  { to: "/merge", label: "Merge", icon: GitMerge },
  { to: "/settings", label: "Settings", icon: Settings },
  { to: "/library", label: "Library", icon: Library },
];

export function AppShell() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl flex-col px-3 pb-24 pt-4 sm:px-6 sm:pb-8">
      <header className="glass mb-4 flex items-center justify-between rounded-3xl px-4 py-3">
        <button
          type="button"
          className="flex items-center gap-3"
          onClick={() => navigate("/library")}
        >
          <span className="grid h-9 w-9 place-items-center rounded-2xl bg-white/15 text-sm font-semibold">
            Ai
          </span>
          <span>
            <span className="block text-sm font-semibold tracking-tight">Ainiconva</span>
            <span className="block text-xs text-white/60">GitHub for AI chats</span>
          </span>
        </button>
        <div className="flex items-center gap-2">
          <span className="hidden max-w-[180px] truncate text-xs text-white/60 sm:inline">
            {user?.email}
          </span>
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

      <div className="flex flex-1 gap-4">
        <nav className="glass hidden w-52 shrink-0 flex-col gap-1 self-start rounded-3xl p-2 md:flex">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `flex items-center gap-2 rounded-2xl px-3 py-2.5 text-sm ${
                  isActive ? "bg-white/18" : "text-white/70 hover:bg-white/10"
                }`
              }
            >
              <link.icon className="h-4 w-4" />
              {link.label}
            </NavLink>
          ))}
        </nav>
        <main className="min-w-0 flex-1">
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
