import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../hooks/useAuth";
import { isSafeNextPath } from "../lib/authOtpParse";
import { MfaGate } from "./MfaGate";
import { ScreenSkeleton } from "./Skeleton";

export function RequireAuth() {
  const { t } = useTranslation();
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) {
    return <ScreenSkeleton label={t("common.loading")} />;
  }
  if (!user) {
    const safe = isSafeNextPath(`${location.pathname}${location.search}`) ?? "/library";
    return <Navigate to={`/?next=${encodeURIComponent(safe)}`} replace />;
  }
  return (
    <MfaGate>
      <Outlet />
    </MfaGate>
  );
}
