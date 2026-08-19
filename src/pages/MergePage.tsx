import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ChatTranscript } from "../components/ChatTranscript";
import type { SessionMessage } from "../lib/format";
import { getSession, listSessions, mergeSessions } from "../lib/sessions";
import type { SessionListRow } from "../lib/database.types";

export function MergePage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<SessionListRow[]>([]);
  const [leftId, setLeftId] = useState(params.get("left") ?? "");
  const [rightId, setRightId] = useState("");
  const [title, setTitle] = useState("Merged session");
  const [preview, setPreview] = useState<SessionMessage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    listSessions()
      .then(setSessions)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Load failed"));
  }, []);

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
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Preview failed"));
  }, [leftId, rightId]);

  async function onMerge(event: React.FormEvent) {
    event.preventDefault();
    if (!leftId || !rightId || leftId === rightId) {
      setError("Pick two different sessions");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const created = await mergeSessions(leftId, rightId, title.trim() || "Merged session");
      navigate(`/chat/${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Merge failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="space-y-4 pb-2" onSubmit={onMerge}>
      <div className="glass grid gap-3 rounded-3xl p-3 sm:grid-cols-2 sm:p-4">
        <label className="text-sm">
          First session
          <select
            className="mt-1 min-h-11 w-full rounded-2xl border border-white/20 bg-[#10162a] px-3 py-3"
            value={leftId}
            onChange={(e) => setLeftId(e.target.value)}
          >
            <option value="">Select…</option>
            {options.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          Second session
          <select
            className="mt-1 min-h-11 w-full rounded-2xl border border-white/20 bg-[#10162a] px-3 py-3"
            value={rightId}
            onChange={(e) => setRightId(e.target.value)}
          >
            <option value="">Select…</option>
            {options.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm sm:col-span-2">
          Merged title
          <input
            className="mt-1 min-h-11 w-full rounded-2xl border border-white/20 bg-white/10 px-3 py-3 outline-none"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <button className="glass-strong rounded-full px-4 py-3 text-sm sm:col-span-2" disabled={busy} type="submit">
          Merge into new cloud session
        </button>
      </div>
      {error ? <p className="text-sm text-rose-200">{error}</p> : null}
      <ChatTranscript messages={preview} />
    </form>
  );
}
