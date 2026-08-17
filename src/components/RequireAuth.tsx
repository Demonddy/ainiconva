import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export function RequireAuth() {
  const { user, loading } = useAuth();
  if (loading) {
    return <div className="grid min-h-dvh place-items-center text-white/70">Loading Ainiconva…</div>;
  }
  if (!user) return <Navigate to="/" replace />;
  return <Outlet />;
}
