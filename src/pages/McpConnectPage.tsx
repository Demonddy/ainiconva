import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { MfaGate } from "../components/MfaGate";
import { useAuth } from "../hooks/useAuth";
import { BrandLockup } from "../components/BrandMark";

type Phase = "working" | "redirecting" | "error";

export function McpConnectPage() {
  const { t } = useTranslation();
  const { session, loading } = useAuth();
  const [searchParams] = useSearchParams();
  const stateToken = searchParams.get("st");

  if (loading) {
    return <div className="grid min-h-dvh place-items-center text-white/70">{t("common.loading")}</div>;
  }

  if (!stateToken) {
    return (
      <ConnectShell>
        <p className="mt-3 text-sm text-rose-200">{t("mcpConnect.missingState")}</p>
        <Link className="mt-5 inline-block text-sm underline decoration-white/30" to="/settings">
          {t("mcpConnect.backToConnect")}
        </Link>
      </ConnectShell>
    );
  }

  if (!session?.access_token) {
    return (
      <ConnectShell>
        <p className="mt-3 text-sm text-white/70">{t("mcpConnect.signInHint")}</p>
        <Link
          className="glass-strong mt-5 inline-flex rounded-full px-5 py-3 text-sm font-medium"
          to={`/?next=${encodeURIComponent(`/connect/mcp?st=${stateToken}`)}`}
        >
          {t("auth.signIn")}
        </Link>
      </ConnectShell>
    );
  }

  return (
    <MfaGate>
      <McpConnectFinish stateToken={stateToken} accessToken={session.access_token} />
    </MfaGate>
  );
}

function ConnectShell({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-4 py-8">
      <div className="glass rounded-3xl p-6 sm:p-8">
        <BrandLockup kicker={`${t("brand.name")} MCP`} />
        <h1 className="mt-4 text-2xl font-semibold">{t("mcpConnect.title")}</h1>
        {children}
      </div>
    </div>
  );
}

function McpConnectFinish({ stateToken, accessToken }: { stateToken: string; accessToken: string }) {
  const { t } = useTranslation();
  const [phase, setPhase] = useState<Phase>("working");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch("/oauth/complete-supabase", {
          method: "POST",
          credentials: "include",
          headers: {
            Authorization: `Bearer ${accessToken}`,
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
  }, [accessToken, stateToken, t]);

  return (
    <ConnectShell>
      {phase === "error" ? (
        <>
          <p className="mt-3 text-sm text-rose-200">{error ?? t("mcpConnect.failed")}</p>
          <Link className="mt-5 inline-block text-sm underline decoration-white/30" to="/settings">
            {t("mcpConnect.backToConnect")}
          </Link>
        </>
      ) : (
        <p className="mt-3 text-sm text-white/70">
          {phase === "redirecting" ? t("mcpConnect.redirecting") : t("mcpConnect.working")}
        </p>
      )}
    </ConnectShell>
  );
}
