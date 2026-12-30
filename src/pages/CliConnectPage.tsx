import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { MfaGate } from "../components/MfaGate";
import { useAuth } from "../hooks/useAuth";
import { BrandLockup } from "../components/BrandMark";
import { createAccessToken } from "../lib/sessions";
import { FormSkeleton, ScreenSkeleton } from "../components/Skeleton";

type Phase = "working" | "done" | "error";

const PORT_MIN = 8400;
const PORT_MAX = 8479;
const STATE_RE = /^[a-f0-9]{32}$/i;

export function CliConnectPage() {
  const { t } = useTranslation();
  const { session, loading } = useAuth();
  const [searchParams] = useSearchParams();
  const port = Number(searchParams.get("port"));
  const stateToken = searchParams.get("st") ?? "";
  const valid = Number.isInteger(port) && port >= PORT_MIN && port <= PORT_MAX && STATE_RE.test(stateToken);
  const nextPath = `/connect/cli?port=${encodeURIComponent(String(port || ""))}&st=${encodeURIComponent(stateToken)}`;

  if (loading) {
    return <ScreenSkeleton label={t("common.loading")} />;
  }

  if (!valid) {
    return (
      <CliShell>
        <p className="mt-3 text-sm text-rose-200">{t("cliConnect.missingState")}</p>
        <Link className="mt-5 inline-block text-sm underline decoration-white/30" to="/settings">
          {t("cliConnect.backToConnect")}
        </Link>
      </CliShell>
    );
  }

  if (!session?.access_token) {
    return (
      <CliShell>
        <p className="mt-3 text-sm text-white/70">{t("cliConnect.signInHint")}</p>
        <Link
          className="glass-strong mt-5 inline-flex rounded-full px-5 py-3 text-sm font-medium"
          to={`/?next=${encodeURIComponent(nextPath)}`}
        >
          {t("auth.signIn")}
        </Link>
      </CliShell>
    );
  }

  return (
    <MfaGate>
      <CliConnectFinish port={port} stateToken={stateToken} />
    </MfaGate>
  );
}

function CliShell({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-4 py-8">
      <div className="glass rounded-3xl p-6 sm:p-8">
        <BrandLockup kicker={`${t("brand.name")} CLI`} />
        <h1 className="mt-4 text-2xl font-semibold">{t("cliConnect.title")}</h1>
        {children}
      </div>
    </div>
  );
}

function CliConnectFinish({ port, stateToken }: { port: number; stateToken: string }) {
  const { t } = useTranslation();
  const [phase, setPhase] = useState<Phase>("working");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const created = await createAccessToken(`CLI · ${new Date().toISOString().slice(0, 16)}`);
        if (cancelled) return;
        const form = document.createElement("form");
        form.method = "POST";
        form.action = `http://127.0.0.1:${port}/callback`;
        form.style.display = "none";
        const add = (name: string, value: string) => {
          const input = document.createElement("input");
          input.type = "hidden";
          input.name = name;
          input.value = value;
          form.appendChild(input);
        };
        add("state", stateToken);
        add("token", created.token);
        document.body.appendChild(form);
        setPhase("done");
        form.submit();
      } catch (err) {
        if (cancelled) return;
        setPhase("error");
        setError(err instanceof Error ? err.message : t("cliConnect.failed"));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [port, stateToken, t]);

  return (
    <CliShell>
      {phase === "error" ? (
        <>
          <p className="mt-3 text-sm text-rose-200">{error ?? t("cliConnect.failed")}</p>
          <Link className="mt-5 inline-block text-sm underline decoration-white/30" to="/settings">
            {t("cliConnect.backToConnect")}
          </Link>
        </>
      ) : (
        <div className="mt-5">
          <FormSkeleton label={phase === "done" ? t("cliConnect.done") : t("cliConnect.working")} />
        </div>
      )}
    </CliShell>
  );
}
