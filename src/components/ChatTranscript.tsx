import { useTranslation } from "react-i18next";
import { Download } from "lucide-react";
import { conversationMessages, type SessionMessage } from "../lib/format";
import { isAudioMime, isImageMime, safeHttpUrl, type SessionFileRef } from "../lib/sessionLimits";
import { looksEncrypted } from "../lib/sessionUrl";
import { PendingReplySkeleton } from "./Skeleton";

function isUserMessage(message: SessionMessage) {
  const role = String(message.role ?? "").toLowerCase().trim();
  if (
    role === "assistant" ||
    role === "ai" ||
    role === "model" ||
    role === "bot" ||
    role === "system" ||
    role === "tool"
  ) {
    return false;
  }
  return role === "user" || role === "human";
}

export function MessageBubble({ message }: { message: SessionMessage }) {
  const { t } = useTranslation();
  const isUser = isUserMessage(message);
  const isSystem = String(message.role ?? "").toLowerCase() === "system";
  const label = isUser
    ? t("chat.you")
    : isSystem
      ? t("chat.system")
      : message.model
        ? `${t("chat.ai")} · ${message.model}`
        : t("chat.ai");
  const content = looksEncrypted(message.content) ? t("chat.encrypted") : message.content;

  return (
    <div className={`flex w-full min-w-0 shrink-0 ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`min-w-0 w-fit max-w-[min(88%,38rem)] rounded-[20px] border px-3.5 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] backdrop-blur-xl md:max-w-[min(72%,38rem)] md:rounded-[22px] md:px-4 md:py-3 ${
          isUser
            ? "ms-[8%] border-sky-200/40 bg-sky-400/15 md:ms-[28%]"
            : isSystem
              ? "me-[8%] border-white/25 bg-white/10 md:me-[28%]"
              : "me-[8%] border-violet-200/40 bg-violet-400/15 md:me-[28%]"
        }`}
      >
        <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-white/70">
          {label}
        </div>
        {content ? (
          <pre className="m-0 max-w-full whitespace-pre-wrap break-words [overflow-wrap:anywhere] font-sans text-[15px] leading-relaxed text-white/95">
            {content}
          </pre>
        ) : null}
        {message.attachments?.length ? <AttachmentGrid files={message.attachments} /> : null}
      </div>
    </div>
  );
}

function AttachmentGrid({ files }: { files: SessionFileRef[] }) {
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {files.map((file) => {
        const href = safeHttpUrl(file.url);
        if (href && isImageMime(file.mime)) {
          return (
            <a key={file.id} href={href} target="_blank" rel="noopener noreferrer" className="block">
              <img
                src={href}
                alt={file.name}
                className="max-h-64 max-w-full rounded-xl border border-white/15 object-contain"
              />
            </a>
          );
        }
        if (href && isAudioMime(file.mime)) {
          return (
            <div key={file.id} className="flex min-w-[14rem] max-w-full flex-col gap-1 rounded-xl bg-black/25 px-3 py-2">
              <span className="max-w-[16rem] truncate text-xs text-white/85">{file.name}</span>
              <audio controls preload="metadata" src={href} className="h-8 w-full min-w-[14rem]" />
            </div>
          );
        }
        if (!href) {
          return (
            <span
              key={file.id}
              className="inline-flex items-center gap-1.5 rounded-full bg-black/25 px-3 py-1.5 text-xs text-white/85"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="max-w-[12rem] truncate">{file.name}</span>
            </span>
          );
        }
        return (
          <a
            key={file.id}
            href={href}
            download={file.name}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-black/25 px-3 py-1.5 text-xs text-white/85"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="max-w-[12rem] truncate">{file.name}</span>
          </a>
        );
      })}
    </div>
  );
}

export function ChatTranscript({
  messages,
  looseFiles,
  pending,
}: {
  messages: SessionMessage[];
  looseFiles?: SessionFileRef[];
  pending?: boolean;
}) {
  const { t } = useTranslation();
  const turns = conversationMessages(messages);
  if (!turns.length && !looseFiles?.length && !pending) {
    return <div className="glass rounded-3xl px-6 py-16 text-center text-white/70">{t("chat.empty")}</div>;
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-3 overflow-x-hidden">
      {looseFiles?.length ? (
        <div className="glass rounded-3xl p-3">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-white/60">{t("chat.sessionFiles")}</p>
          <AttachmentGrid files={looseFiles} />
        </div>
      ) : null}
      {turns.map((message, index) => (
        <MessageBubble key={`${message.role}-${index}-${message.created_at ?? ""}`} message={message} />
      ))}
      {pending ? <PendingReplySkeleton /> : null}
    </div>
  );
}
