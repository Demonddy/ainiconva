import type { SessionMessage } from "../lib/format";
import { looksEncrypted } from "../lib/sessionUrl";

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
  const isUser = isUserMessage(message);
  const isSystem = String(message.role ?? "").toLowerCase() === "system";
  const label = isUser ? "You" : isSystem ? "System" : message.model ? `AI · ${message.model}` : "AI";
  const content = looksEncrypted(message.content)
    ? "This message is encrypted and could not be shown."
    : message.content;

  return (
    <div
      className={`flex w-full min-w-0 shrink-0 ${isUser ? "justify-end" : "justify-start"}`}
    >
      <div
        className={`min-w-0 w-fit max-w-[min(88%,38rem)] rounded-[20px] border px-3.5 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] backdrop-blur-xl md:max-w-[min(72%,38rem)] md:rounded-[22px] md:px-4 md:py-3 ${
          isUser
            ? "ml-[8%] border-sky-200/40 bg-sky-400/15 md:ml-[28%]"
            : isSystem
              ? "mr-[8%] border-white/25 bg-white/10 md:mr-[28%]"
              : "mr-[8%] border-violet-200/40 bg-violet-400/15 md:mr-[28%]"
        }`}
      >
        <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-white/70">
          {label}
        </div>
        <pre className="m-0 max-w-full whitespace-pre-wrap break-words [overflow-wrap:anywhere] font-sans text-[15px] leading-relaxed text-white/95">
          {content}
        </pre>
      </div>
    </div>
  );
}

export function ChatTranscript({ messages }: { messages: SessionMessage[] }) {
  if (!messages.length) {
    return (
      <div className="glass rounded-3xl px-6 py-16 text-center text-white/70">
        No messages yet. Add a prompt or import a conversation.
      </div>
    );
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-3 overflow-x-hidden">
      {messages.map((message, index) => (
        <MessageBubble key={`${message.role}-${index}-${message.created_at ?? ""}`} message={message} />
      ))}
    </div>
  );
}
