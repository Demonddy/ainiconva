import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { GitMerge, HeartHandshake, Library, LogOut, Settings } from "lucide-react";
import { useTranslation } from "react-i18next";
import { BRAND } from "../i18n/brand";
import { useAuth } from "../hooks/useAuth";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { SessionHistorySidebar } from "./SessionHistorySidebar";
import { UserAvatar } from "./UserAvatar";

export function ChatShell() {
  const { t } = useTranslation();
  const { user, profile, signOut } = useAuth();
  const displayName = profile?.display_name?.trim() || user?.email?.split("@")[0] || t("nav.profile");
  const navigate = useNavigate();
  const location = useLocation();
  const isChat = location.pathname.startsWith("/chat/");
  const mobileLinks = [
    { to: "/merge", label: t("nav.merge"), icon: GitMerge },
    { to: "/settings", label: t("nav.settings"), icon: Settings },
    { to: "/library", label: t("nav.library"), icon: Library },
  ];

  return (
    <div
      className={
        isChat
          ? "mx-auto flex h-dvh max-w-7xl flex-col overflow-hidden md:px-6 md:pb-4 md:pt-4"
          : "mx-auto flex h-dvh max-w-7xl flex-col overflow-hidden px-3 pb-[calc(4.25rem+env(safe-area-inset-bottom))] pt-[max(6px,env(safe-area-inset-top))] sm:px-6 md:pb-4 md:pt-4"
      }
    >
      <header
        className={
          isChat
            ? "relative z-30 mb-3 hidden min-w-0 shrink-0 items-center justify-between gap-3 rounded-3xl px-3 py-2.5 md:flex md:glass"
            : "glass relative z-30 mb-2 flex min-w-0 shrink-0 items-center justify-between gap-3 rounded-2xl px-2.5 sm:mb-3 sm:rounded-3xl sm:px-4 sm:py-2.5"
        }
      >
        <button type="button" className="flex min-w-0 items-center gap-2.5" onClick={() => navigate("/library")}>
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-white/15 text-xs font-semibold sm:h-9 sm:w-9 sm:rounded-2xl sm:text-sm">
            Ai
          </span>
          <span className="min-w-0 text-start">
            <span className="block truncate text-sm font-semibold tracking-tight">{BRAND}</span>
            <span className="hidden truncate text-xs text-white/60 sm:block">{t("brand.tagline")}</span>
          </span>
        </button>
        <div className="flex shrink-0 items-center gap-2">
          <LanguageSwitcher compact />
          <button
            type="button"
            className="hidden items-center rounded-full border-2 border-white px-3 py-1.5 text-xs font-medium sm:inline-flex"
            onClick={() => navigate("/donate")}
            title={t("nav.donate")}
          >
            <HeartHandshake className="inline h-3.5 w-3.5 sm:me-1" />
            <span className="hidden sm:inline">{t("nav.donate")}</span>
          </button>
          <button
            type="button"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-2xl hover:bg-white/10"
            onClick={() => navigate("/profile")}
            aria-label={t("nav.profile")}
            title={displayName}
          >
            <UserAvatar name={displayName} email={user?.email} size="sm" />
          </button>
          <button
            type="button"
            className="glass-strong hidden shrink-0 rounded-full px-3 py-2 text-xs md:inline-flex"
            onClick={async () => {
              await signOut();
              navigate("/");
            }}
          >
            <LogOut className="me-1 inline h-3.5 w-3.5" />
            {t("nav.signOut")}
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
        <nav className="tab-bar glass fixed inset-x-3 bottom-3 z-20 grid grid-cols-3 rounded-3xl p-1 md:hidden">
          {mobileLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-2xl text-[10px] font-medium ${
                  isActive ? "bg-white/16 text-white" : "text-white/55"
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
