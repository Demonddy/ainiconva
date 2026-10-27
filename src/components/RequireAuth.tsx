import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../hooks/useAuth";
import { MfaGate } from "./MfaGate";

export function RequireAuth() {
  const { t } = useTranslation();
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) {
    return <div className="grid min-h-dvh place-items-center text-white/70">{t("common.loading")}</div>;
  }
  if (!user) {
    const next = `${location.pathname}${location.search}`;
    const safe = next.startsWith("/") && !next.startsWith("//") ? next : "/library";
    return <Navigate to={`/?next=${encodeURIComponent(safe)}`} replace />;
  }
  return (
    <MfaGate>
      <Outlet />
    </MfaGate>
  );
}
