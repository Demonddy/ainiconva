import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChatTranscript } from "../components/ChatTranscript";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import type { SessionMessage } from "../lib/format";
import { mergeFilesOntoMessages } from "../lib/sessionFiles";
import type { SessionFileRef } from "../lib/sessionLimits";
import { mcpApiBase } from "../lib/sessionUrl";
import { displaySessionTitle } from "../i18n/displayTitle";
import { BrandLockup } from "../components/BrandMark";
import { ChatThreadSkeleton } from "../components/Skeleton";

type SharePayload = {
  title?: string;
  messages?: SessionMessage[];
  files?: SessionFileRef[];
  error?: string;
};

export function SharePage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const [params] = useSearchParams();
  const secret = params.get("s")?.trim() ?? "";
  const [title, setTitle] = useState("");
  const [messages, setMessages] = useState<SessionMessage[] | null>(null);
  const [looseFiles, setLooseFiles] = useState<SessionFileRef[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    if (!secret) {
      setError(t("errors.missingShareSecret"));
      setMessages([]);
      return;
    }

    const url = `${mcpApiBase()}/session/${id}?s=${encodeURIComponent(secret)}&format=json`;
    void fetch(url, { headers: { Accept: "application/json" } })
      .then(async (res) => {
        const body = (await res.json()) as SharePayload;
        if (!res.ok) throw new Error(body.error || t("errors.sessionNotFound"));
        setTitle(typeof body.title === "string" && body.title ? body.title : t("share.fallbackTitle"));
        const mapped = (body.messages ?? []).map((m) => ({
          role: (m.role === "user" || m.role === "system" ? m.role : "assistant") as SessionMessage["role"],
          content: String(m.content ?? ""),
          model: m.model,
          created_at: m.created_at,
          attachments: m.attachments,
        }));
        const files = body.files ?? [];
        const merged = mergeFilesOntoMessages(mapped, files);
        setMessages(merged.messages);
        setLooseFiles(merged.looseFiles);
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : t("errors.couldNotLoadSession"));
        setMessages([]);
      });
  }, [id, secret, t]);

  return (
    <div className="mx-auto flex h-full max-w-3xl flex-col overflow-y-auto px-3 py-4 sm:px-6 sm:py-6">
      <header className="mb-4 px-1 py-2 sm:glass sm:rounded-3xl sm:px-5 sm:py-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <BrandLockup size="sm" />
            <h1 className="mt-3 text-xl font-semibold">{displaySessionTitle(title || t("share.fallbackTitle"), t)}</h1>
            <p className="mt-1 text-sm text-white/60">{t("share.layout")}</p>
          </div>
          <LanguageSwitcher compact />
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <Link className="text-sky-200/90 underline-offset-2 hover:underline" to="/library">
            {t("share.openLibrary")}
          </Link>
          <Link className="text-white/55 underline-offset-2 hover:text-white/85 hover:underline" to="/privacy">
            {t("nav.privacy")}
          </Link>
        </div>
      </header>
      {error ? <p className="mb-3 text-sm text-rose-200">{error}</p> : null}
      {messages ? (
        <ChatTranscript messages={messages} looseFiles={looseFiles.length ? looseFiles : undefined} />
      ) : (
        <ChatThreadSkeleton label={t("share.loading")} />
      )}
    </div>
  );
}
