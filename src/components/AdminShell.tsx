import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { Activity, KeyRound, LayoutDashboard, Library, LogOut, ScrollText, Shield, Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import { BRAND } from "../i18n/brand";
import { useAuth } from "../hooks/useAuth";
import { LanguageSwitcher } from "./LanguageSwitcher";

export function AdminShell() {
  const { t } = useTranslation();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const links = [
    { to: "/admin", end: true, label: t("admin.nav.overview"), icon: LayoutDashboard },
    { to: "/admin/users", end: false, label: t("admin.nav.users"), icon: Users },
    { to: "/admin/sessions", end: false, label: t("admin.nav.sessions"), icon: Library },
    { to: "/admin/tokens", end: false, label: t("admin.nav.tokens"), icon: KeyRound },
    { to: "/admin/health", end: false, label: t("admin.nav.health"), icon: Activity },
    { to: "/admin/audit", end: false, label: t("admin.nav.audit"), icon: ScrollText },
    { to: "/admin/operators", end: false, label: t("admin.nav.operators"), icon: Shield },
  ];

  return (
    <div className="mx-auto flex h-dvh max-w-7xl flex-col overflow-hidden px-3 pb-[calc(4.25rem+env(safe-area-inset-bottom))] pt-[max(6px,env(safe-area-inset-top))] sm:px-6 md:pb-4 md:pt-4">
      <header className="glass relative z-30 mb-2 flex min-w-0 shrink-0 items-center justify-between gap-3 rounded-2xl px-2.5 sm:mb-3 sm:rounded-3xl sm:px-4 sm:py-2.5">
        <button type="button" className="flex min-w-0 items-center gap-2.5" onClick={() => navigate("/admin")}>
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-violet-400/25 text-xs font-semibold sm:h-9 sm:w-9 sm:rounded-2xl sm:text-sm">
            <Shield className="h-4 w-4" />
          </span>
          <span className="min-w-0 text-start">
            <span className="block truncate text-sm font-semibold tracking-tight">{t("admin.brand")}</span>
            <span className="hidden truncate text-xs text-white/60 sm:block">{BRAND}</span>
          </span>
        </button>
        <div className="flex shrink-0 items-center gap-2">
          <LanguageSwitcher compact />
          <button
            type="button"
            className="hidden rounded-full px-3 py-1.5 text-xs text-white/70 hover:bg-white/10 sm:inline-flex"
            onClick={() => navigate("/library")}
          >
            {t("admin.exit")}
          </button>
          <span className="hidden max-w-[180px] truncate text-xs text-white/55 md:inline">{user?.email}</span>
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
        <nav className="glass hidden h-full w-52 shrink-0 flex-col gap-0.5 self-stretch overflow-y-auto rounded-3xl p-2 lg:flex">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `flex items-center gap-2 rounded-2xl px-3 py-2 text-sm ${
                  isActive ? "bg-white/18 text-white" : "text-white/70 hover:bg-white/10"
                }`
              }
            >
              <link.icon className="h-4 w-4" />
              {link.label}
            </NavLink>
          ))}
        </nav>
        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>

      <nav className="tab-bar glass fixed inset-x-3 bottom-3 z-20 flex gap-1 overflow-x-auto rounded-3xl p-1 lg:hidden">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            className={({ isActive }) =>
              `flex min-h-11 min-w-[4.5rem] flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 text-[10px] font-medium ${
                isActive ? "bg-white/16 text-white" : "text-white/55"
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
