import { Navigate, Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../hooks/useAuth";

export function RequireAuth() {
  const { t } = useTranslation();
  const { user, loading } = useAuth();
  if (loading) {
    return <div className="grid min-h-dvh place-items-center text-white/70">{t("common.loading")}</div>;
  }
  if (!user) return <Navigate to="/" replace />;
  return <Outlet />;
}
