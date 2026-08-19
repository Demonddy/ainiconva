import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChatTranscript } from "../components/ChatTranscript";
import { DarkSelect } from "../components/DarkSelect";
import type { SessionMessage } from "../lib/format";
import { getSession, listSessions, mergeSessions } from "../lib/sessions";
import type { SessionListRow } from "../lib/database.types";
import { displaySessionTitle } from "../i18n/displayTitle";

export function MergePage() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<SessionListRow[]>([]);
  const [leftId, setLeftId] = useState(params.get("left") ?? "");
  const [rightId, setRightId] = useState("");
  const [title, setTitle] = useState("");
  const [preview, setPreview] = useState<SessionMessage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setTitle((current) => current || t("session.merged"));
  }, [t]);

  useEffect(() => {
    listSessions()
      .then(setSessions)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : t("errors.loadFailed")));
  }, [t]);

  const options = useMemo(
    () => sessions.filter((s): s is SessionListRow & { id: string; title: string } => Boolean(s.id && s.title)),
    [sessions],
  );

  useEffect(() => {
    if (!leftId || !rightId || leftId === rightId) {
      setPreview([]);
      return;
    }
    Promise.all([getSession(leftId), getSession(rightId)])
      .then(([left, right]) => {
        setPreview([
          ...left.messages.map((m) => ({
            role: m.role as SessionMessage["role"],
            content: m.content,
            model: m.model ?? undefined,
          })),
          ...right.messages.map((m) => ({
            role: m.role as SessionMessage["role"],
            content: m.content,
            model: m.model ?? undefined,
          })),
        ]);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : t("errors.previewFailed")));
  }, [leftId, rightId, t]);

  async function onMerge(event: React.FormEvent) {
    event.preventDefault();
    if (!leftId || !rightId || leftId === rightId) {
      setError(t("errors.pickTwoSessions"));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const created = await mergeSessions(leftId, rightId, title.trim() || t("session.merged"));
      navigate(`/chat/${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("errors.mergeFailed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="space-y-4 pb-2" onSubmit={onMerge}>
      <div className="glass grid gap-3 rounded-3xl p-3 sm:grid-cols-2 sm:p-4">
        <label className="text-sm">
          {t("merge.first")}
          <DarkSelect
            ariaLabel={t("merge.first")}
            value={leftId}
            options={[
              { value: "", label: t("common.select") },
              ...options.map((s) => ({ value: s.id, label: displaySessionTitle(s.title, t) })),
            ]}
            onChange={setLeftId}
          />
        </label>
        <label className="text-sm">
          {t("merge.second")}
          <DarkSelect
            ariaLabel={t("merge.second")}
            value={rightId}
            options={[
              { value: "", label: t("common.select") },
              ...options.map((s) => ({ value: s.id, label: displaySessionTitle(s.title, t) })),
            ]}
            onChange={setRightId}
          />
        </label>
        <label className="text-sm sm:col-span-2">
          {t("merge.title")}
          <input
            className="mt-1 min-h-11 w-full rounded-2xl border border-white/20 bg-transparent px-3 py-3 outline-none"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <button className="glass-strong rounded-full px-4 py-3 text-sm sm:col-span-2" disabled={busy} type="submit">
          {t("merge.submit")}
        </button>
      </div>
      {error ? <p className="text-sm text-rose-200">{error}</p> : null}
      <ChatTranscript messages={preview} />
    </form>
  );
}
