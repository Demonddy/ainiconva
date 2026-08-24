import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../hooks/useAuth";
import { BRAND } from "../i18n/brand";

type Phase = "auth" | "working" | "done" | "error";

const PORT_MIN = 8400;
const PORT_MAX = 8479;
const STATE_RE = /^[a-f0-9]{32}$/i;

export function CliConnectPage() {
  const { t } = useTranslation();
  const { session, loading } = useAuth();
  const [searchParams] = useSearchParams();
  const [phase, setPhase] = useState<Phase>("auth");
  const [error, setError] = useState<string | null>(null);
  const port = Number(searchParams.get("port"));
  const stateToken = searchParams.get("st") ?? "";

  useEffect(() => {
    if (loading) return;
    if (!Number.isInteger(port) || port < PORT_MIN || port > PORT_MAX || !STATE_RE.test(stateToken)) {
      setPhase("error");
      setError(t("cliConnect.missingState"));
      return;
    }
    if (!session?.access_token || !session.refresh_token) {
      setPhase("auth");
      return;
    }

    setPhase("working");
    setError(null);

    const callback = new URL(`http://127.0.0.1:${port}/callback`);
    callback.searchParams.set("state", stateToken);
    callback.searchParams.set("access_token", session.access_token);
    callback.searchParams.set("refresh_token", session.refresh_token);
    window.location.replace(callback.toString());
  }, [loading, session?.access_token, session?.refresh_token, port, stateToken, t]);

  const nextPath = `/connect/cli?port=${encodeURIComponent(String(port || ""))}&st=${encodeURIComponent(stateToken)}`;

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-4 py-8">
      <div className="glass rounded-3xl p-6 sm:p-8">
        <p className="text-sm uppercase tracking-[0.18em] text-white/55">{BRAND} CLI</p>
        <h1 className="mt-2 text-2xl font-semibold">{t("cliConnect.title")}</h1>

        {phase === "auth" ? (
          <>
            <p className="mt-3 text-sm text-white/70">{t("cliConnect.signInHint")}</p>
            <Link
              className="glass-strong mt-5 inline-flex rounded-full px-5 py-3 text-sm font-medium"
              to={`/?next=${encodeURIComponent(nextPath)}`}
            >
              {t("auth.signIn")}
            </Link>
          </>
        ) : null}

        {phase === "working" ? <p className="mt-3 text-sm text-white/70">{t("cliConnect.working")}</p> : null}

        {phase === "done" ? <p className="mt-3 text-sm text-emerald-100">{t("cliConnect.done")}</p> : null}

        {phase === "error" ? (
          <>
            <p className="mt-3 text-sm text-rose-200">{error ?? t("cliConnect.failed")}</p>
            <Link className="mt-5 inline-block text-sm underline decoration-white/30" to="/settings">
              {t("cliConnect.backToConnect")}
            </Link>
          </>
        ) : null}
      </div>
    </div>
  );
}
