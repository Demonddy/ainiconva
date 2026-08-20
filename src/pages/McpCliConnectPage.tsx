import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../hooks/useAuth";
import { BRAND } from "../i18n/brand";

type Phase = "auth" | "working" | "done" | "error";

export function McpCliConnectPage() {
  const { t } = useTranslation();
  const { session, loading } = useAuth();
  const [searchParams] = useSearchParams();
  const [phase, setPhase] = useState<Phase>("auth");
  const [error, setError] = useState<string | null>(null);

  const port = searchParams.get("port");
  const state = searchParams.get("state");

  useEffect(() => {
    if (loading) return;
    if (!port || !state || !/^\d+$/.test(port)) {
      setPhase("error");
      setError(t("mcpCliConnect.missingParams"));
      return;
    }
    if (!session?.access_token || !session.refresh_token) {
      setPhase("auth");
      return;
    }

    let cancelled = false;
    setPhase("working");
    setError(null);

    void (async () => {
      try {
        const response = await fetch(`http://127.0.0.1:${port}/callback`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            state,
            access_token: session.access_token,
            refresh_token: session.refresh_token,
            expires_at: session.expires_at,
          }),
        });
        const data = (await response.json()) as { ok?: boolean; error?: string };
        if (!response.ok || !data.ok) {
          throw new Error(data.error || t("mcpCliConnect.failed"));
        }
        if (cancelled) return;
        setPhase("done");
      } catch (err) {
        if (cancelled) return;
        setPhase("error");
        setError(err instanceof Error ? err.message : t("mcpCliConnect.failed"));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [loading, port, session?.access_token, session?.refresh_token, session?.expires_at, state, t]);

  const signInHref = `/?next=${encodeURIComponent(
    `/connect/cli?port=${port ?? ""}&state=${encodeURIComponent(state ?? "")}`,
  )}`;

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-4 py-8">
      <div className="glass rounded-3xl p-6 sm:p-8">
        <p className="text-sm uppercase tracking-[0.18em] text-white/55">{BRAND} CLI</p>
        <h1 className="mt-2 text-2xl font-semibold">{t("mcpCliConnect.title")}</h1>

        {phase === "auth" ? (
          <>
            <p className="mt-3 text-sm text-white/70">{t("mcpCliConnect.signInHint")}</p>
            <Link className="glass-strong mt-5 inline-flex rounded-full px-5 py-3 text-sm font-medium" to={signInHref}>
              {t("auth.signIn")}
            </Link>
          </>
        ) : null}

        {phase === "working" ? <p className="mt-3 text-sm text-white/70">{t("mcpCliConnect.working")}</p> : null}

        {phase === "done" ? (
          <p className="mt-3 text-sm text-emerald-200">{t("mcpCliConnect.done")}</p>
        ) : null}

        {phase === "error" ? (
          <>
            <p className="mt-3 text-sm text-rose-200">{error ?? t("mcpCliConnect.failed")}</p>
            <Link className="mt-5 inline-block text-sm underline decoration-white/30" to="/settings">
              {t("mcpConnect.backToConnect")}
            </Link>
          </>
        ) : null}
      </div>
    </div>
  );
}
