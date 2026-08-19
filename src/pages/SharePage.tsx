import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ChatTranscript } from "../components/ChatTranscript";
import type { SessionMessage } from "../lib/format";
import { mcpApiBase } from "../lib/sessionUrl";

type SharePayload = {
  title?: string;
  messages?: SessionMessage[];
  error?: string;
};

export function SharePage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const secret = params.get("s")?.trim() ?? "";
  const [title, setTitle] = useState("Session");
  const [messages, setMessages] = useState<SessionMessage[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    if (!secret) {
      setError("This private chat link is missing its secret.");
      setMessages([]);
      return;
    }

    const url = `${mcpApiBase()}/session/${id}?s=${encodeURIComponent(secret)}&format=json`;
    void fetch(url, { headers: { Accept: "application/json" } })
      .then(async (res) => {
        const body = (await res.json()) as SharePayload;
        if (!res.ok) throw new Error(body.error || "Session not found");
        setTitle(typeof body.title === "string" && body.title ? body.title : "Session");
        setMessages(
          (body.messages ?? []).map((m) => ({
            role: m.role === "user" || m.role === "system" ? m.role : "assistant",
            content: String(m.content ?? ""),
            model: m.model,
            created_at: m.created_at,
          })),
        );
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Could not load session");
        setMessages([]);
      });
  }, [id, secret]);

  return (
    <div className="mx-auto flex h-full max-w-3xl flex-col overflow-y-auto px-3 py-4 sm:px-6 sm:py-6">
      <header className="mb-4 px-1 py-2 sm:glass sm:rounded-3xl sm:px-5 sm:py-4">
        <p className="text-xs uppercase tracking-[0.14em] text-white/55">Ainiconva</p>
        <h1 className="mt-1 text-xl font-semibold">{title}</h1>
        <p className="mt-1 text-sm text-white/60">You on the right · AI on the left</p>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <Link className="text-sky-200/90 underline-offset-2 hover:underline" to="/library">
            Open in library
          </Link>
          <Link className="text-white/55 underline-offset-2 hover:text-white/85 hover:underline" to="/privacy">
            Privacy
          </Link>
        </div>
      </header>
      {error ? <p className="mb-3 text-sm text-rose-200">{error}</p> : null}
      {messages ? <ChatTranscript messages={messages} /> : <p className="text-white/65">Loading chat…</p>}
    </div>
  );
}
