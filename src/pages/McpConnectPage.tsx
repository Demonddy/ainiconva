import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../hooks/useAuth";
import { BRAND } from "../i18n/brand";

type Phase = "auth" | "working" | "redirecting" | "error";

export function McpConnectPage() {
  const { t } = useTranslation();
  const { session, loading } = useAuth();
  const [searchParams] = useSearchParams();
  const [phase, setPhase] = useState<Phase>("auth");
  const [error, setError] = useState<string | null>(null);
  const stateToken = searchParams.get("st");

  useEffect(() => {
    if (loading) return;
    if (!stateToken) {
      setPhase("error");
      setError(t("mcpConnect.missingState"));
      return;
    }
    if (!session?.access_token) {
      setPhase("auth");
      return;
    }

    let cancelled = false;
    setPhase("working");
    setError(null);

    void (async () => {
      try {
        const response = await fetch("/oauth/complete-supabase", {
          method: "POST",
          credentials: "include",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ stateToken }),
        });
        const data = (await response.json()) as {
          redirectTo?: string;
          error?: string;
          error_description?: string;
        };
        if (!response.ok) {
          throw new Error(data.error_description || data.error || t("mcpConnect.failed"));
        }
        if (!data.redirectTo) {
          throw new Error(t("mcpConnect.failed"));
        }
        if (cancelled) return;
        setPhase("redirecting");
        window.location.href = data.redirectTo;
      } catch (err) {
        if (cancelled) return;
        setPhase("error");
        setError(err instanceof Error ? err.message : t("mcpConnect.failed"));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [loading, session?.access_token, stateToken, t]);

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-4 py-8">
      <div className="glass rounded-3xl p-6 sm:p-8">
        <p className="text-sm uppercase tracking-[0.18em] text-white/55">{BRAND} MCP</p>
        <h1 className="mt-2 text-2xl font-semibold">{t("mcpConnect.title")}</h1>

        {phase === "auth" ? (
          <>
            <p className="mt-3 text-sm text-white/70">{t("mcpConnect.signInHint")}</p>
            <Link
              className="glass-strong mt-5 inline-flex rounded-full px-5 py-3 text-sm font-medium"
              to={`/?next=${encodeURIComponent(`/connect/mcp?st=${stateToken ?? ""}`)}`}
            >
              {t("auth.signIn")}
            </Link>
          </>
        ) : null}

        {phase === "working" || phase === "redirecting" ? (
          <p className="mt-3 text-sm text-white/70">
            {phase === "redirecting" ? t("mcpConnect.redirecting") : t("mcpConnect.working")}
          </p>
        ) : null}

        {phase === "error" ? (
          <>
            <p className="mt-3 text-sm text-rose-200">{error ?? t("mcpConnect.failed")}</p>
            <Link className="mt-5 inline-block text-sm underline decoration-white/30" to="/settings">
              {t("mcpConnect.backToConnect")}
            </Link>
          </>
        ) : null}
      </div>
    </div>
  );
}
