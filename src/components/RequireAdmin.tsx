import { Navigate, Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../hooks/useAuth";
import { useIsOperator } from "../hooks/useIsOperator";
import { ScreenSkeleton } from "./Skeleton";

export function RequireAdmin() {
  const { t } = useTranslation();
  const { user, loading, adminReady } = useAuth();
  const isOperator = useIsOperator();

  if (loading || !adminReady) {
    return <ScreenSkeleton label={t("common.loading")} />;
  }
  if (!user) return <Navigate to="/" replace />;
  if (!isOperator) return <Navigate to="/library" replace />;
  return <Outlet />;
}
