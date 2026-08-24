import { Navigate, Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../hooks/useAuth";
import { useIsOperator } from "../hooks/useIsOperator";

export function RequireAdmin() {
  const { t } = useTranslation();
  const { user, loading, adminReady } = useAuth();
  const isOperator = useIsOperator();

  if (loading || !adminReady) {
    return <div className="grid min-h-dvh place-items-center text-white/70">{t("common.loading")}</div>;
  }
  if (!user) return <Navigate to="/" replace />;
  if (!isOperator) return <Navigate to="/library" replace />;
  return <Outlet />;
}
