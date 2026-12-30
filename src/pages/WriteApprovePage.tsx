import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { BrandLockup } from "../components/BrandMark";
import { MfaGate } from "../components/MfaGate";
import { useAuth } from "../hooks/useAuth";
import { supabase } from "../lib/supabase";
import { ScreenSkeleton } from "../components/Skeleton";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type RequestRow = {
  id: string;
  kind: string;
  status: string;
  session_id: string;
};

export function WriteApprovePage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const { session, loading } = useAuth();

  if (loading) {
    return <ScreenSkeleton label={t("common.loading")} />;
  }

  if (!id || !UUID_RE.test(id)) {
    return (
      <ApproveShell>
        <p className="mt-3 text-sm text-rose-200">{t("writeApprove.missing")}</p>
      </ApproveShell>
    );
  }

  if (!session) {
    return (
      <ApproveShell>
        <p className="mt-3 text-sm text-white/70">{t("writeApprove.signInHint")}</p>
        <Link
          className="glass-strong mt-5 inline-flex rounded-full px-5 py-3 text-sm font-medium"
          to={`/?next=${encodeURIComponent(`/approve/${id}`)}`}
        >
          {t("auth.signIn")}
        </Link>
      </ApproveShell>
    );
  }

  return (
    <MfaGate>
      <WriteApproveForm requestId={id} />
    </MfaGate>
  );
}

function ApproveShell({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-4 py-8">
      <div className="glass rounded-3xl p-6 sm:p-8">
        <BrandLockup kicker={t("brand.name")} />
        <h1 className="mt-4 text-2xl font-semibold">{t("writeApprove.title")}</h1>
        {children}
      </div>
    </div>
  );
}

function WriteApproveForm({ requestId }: { requestId: string }) {
  const { t } = useTranslation();
  const [request, setRequest] = useState<RequestRow | null>(null);
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<"approved" | "denied" | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const { data, error: loadError } = await supabase
        .from("session_write_requests")
        .select("id, kind, status, session_id")
        .eq("id", requestId)
        .maybeSingle();
      if (cancelled) return;
      if (loadError || !data) {
        setError(t("writeApprove.notFound"));
        return;
      }
      setRequest(data);
      if (data.status === "approved" || data.status === "denied") {
        setDone(data.status);
      }
      const { data: session } = await supabase.from("sessions").select("title").eq("id", data.session_id).maybeSingle();
      if (!cancelled && session?.title) setTitle(session.title);
    })();
    return () => {
      cancelled = true;
    };
  }, [requestId, t]);

  async function decide(approve: boolean) {
    setBusy(true);
    setError(null);
    try {
      const { error: decideError } = await supabase.rpc("decide_session_write_request", {
        p_id: requestId,
        p_approve: approve,
      });
      if (decideError) throw decideError;
      setDone(approve ? "approved" : "denied");
    } catch (err) {
      setError(err instanceof Error ? err.message : t("writeApprove.failed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <ApproveShell>
      {error ? <p className="mt-3 text-sm text-rose-200">{error}</p> : null}
      {done === "approved" ? <p className="mt-3 text-sm text-emerald-200">{t("writeApprove.approved")}</p> : null}
      {done === "denied" ? <p className="mt-3 text-sm text-white/70">{t("writeApprove.denied")}</p> : null}
      {!done && request ? (
        <>
          <p className="mt-3 text-sm text-white/70">
            {request.kind === "write" ? t("writeApprove.writeBody") : t("writeApprove.readBody")}
          </p>
          {title ? <p className="mt-3 text-sm font-medium text-white">{title}</p> : null}
          <div className="mt-5 flex gap-2">
            <button
              className="btn-mint rounded-full px-4 py-2 text-sm disabled:opacity-50"
              type="button"
              disabled={busy}
              onClick={() => void decide(true)}
            >
              {t("chat.writeApprove")}
            </button>
            <button
              className="rounded-full px-4 py-2 text-sm text-white/80 hover:bg-white/10 disabled:opacity-50"
              type="button"
              disabled={busy}
              onClick={() => void decide(false)}
            >
              {t("chat.writeDeny")}
            </button>
          </div>
        </>
      ) : null}
    </ApproveShell>
  );
}
