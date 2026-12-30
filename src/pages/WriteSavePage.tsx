import { useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { BrandLockup } from "../components/BrandMark";
import { mcpApiBase } from "../lib/sessionUrl";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function WriteSavePage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const [params] = useSearchParams();
  const secret = params.get("w")?.trim() ?? "";
  const [userText, setUserText] = useState("");
  const [assistantText, setAssistantText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [approvalUrl, setApprovalUrl] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function save() {
    if (!id || !UUID_RE.test(id) || !secret) return;
    setBusy(true);
    setError(null);
    setApprovalUrl(null);
    try {
      const local = /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname);
      const endpoint = local
        ? `${mcpApiBase()}/session/${id}?w=${encodeURIComponent(secret)}`
        : `/session/${id}?w=${encodeURIComponent(secret)}`;
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          mode: "append",
          messages: [
            { role: "user", content: userText.trim() },
            { role: "assistant", content: assistantText.trim() },
          ],
        }),
      });
      const body = (await response.json().catch(() => ({}))) as {
        error?: string;
        status?: string;
        approval_url?: string;
        updated?: boolean;
      };
      if (body.status === "pending_approval") {
        setApprovalUrl(body.approval_url ?? null);
        setError(t("writeSave.needsApproval"));
        return;
      }
      if (!response.ok || !body.updated) {
        throw new Error(body.error || t("writeSave.failed"));
      }
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("writeSave.failed"));
    } finally {
      setBusy(false);
    }
  }

  const ready = Boolean(id && UUID_RE.test(id) && secret && userText.trim() && assistantText.trim());

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-4 py-8">
      <div className="glass rounded-3xl p-6 sm:p-8">
        <BrandLockup kicker={t("brand.name")} />
        <h1 className="mt-4 text-2xl font-semibold">{t("writeSave.title")}</h1>
        {!id || !UUID_RE.test(id) || !secret ? (
          <p className="mt-3 text-sm text-rose-200">{t("writeSave.missing")}</p>
        ) : saved ? (
          <p className="mt-3 text-sm text-emerald-200">{t("writeSave.saved")}</p>
        ) : (
          <>
            <p className="mt-3 text-sm text-white/70">{t("writeSave.body")}</p>
            <label className="mt-4 block text-sm text-white/80">
              {t("writeSave.userLabel")}
              <textarea
                className="mt-2 min-h-24 w-full rounded-2xl bg-black/30 p-3 text-sm text-white"
                value={userText}
                onChange={(event) => setUserText(event.target.value)}
              />
            </label>
            <label className="mt-4 block text-sm text-white/80">
              {t("writeSave.assistantLabel")}
              <textarea
                className="mt-2 min-h-32 w-full rounded-2xl bg-black/30 p-3 text-sm text-white"
                value={assistantText}
                onChange={(event) => setAssistantText(event.target.value)}
              />
            </label>
            {error ? <p className="mt-3 text-sm text-rose-200">{error}</p> : null}
            {approvalUrl ? (
              <a className="mt-3 inline-block text-sm underline decoration-white/30" href={approvalUrl}>
                {t("writeSave.openApproval")}
              </a>
            ) : null}
            <button
              className="btn-mint mt-5 rounded-full px-4 py-2 text-sm disabled:opacity-50"
              type="button"
              disabled={!ready || busy}
              onClick={() => void save()}
            >
              {t("writeSave.submit")}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
