import type { SessionMessage } from "../lib/format";
import { looksEncrypted } from "../lib/sessionUrl";

export function MessageBubble({ message }: { message: SessionMessage }) {
  const isUser = message.role === "user";
  const isSystem = message.role === "system";
  const label = isUser ? "You" : isSystem ? "System" : message.model ? `AI · ${message.model}` : "AI";
  const content = looksEncrypted(message.content)
    ? "This message is encrypted and could not be shown."
    : message.content;

  return (
    <div className={`flex w-full ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[88%] sm:max-w-[78%] rounded-[22px] border px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] backdrop-blur-xl ${
          isUser
            ? "border-sky-200/40 bg-sky-400/15"
            : isSystem
              ? "border-white/25 bg-white/10"
              : "border-violet-200/40 bg-violet-400/15"
        }`}
      >
        <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-white/70">
          {label}
        </div>
        <pre className="m-0 whitespace-pre-wrap break-words font-sans text-[15px] leading-relaxed text-white/95">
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
    <div className="flex flex-col gap-3">
      {messages.map((message, index) => (
        <MessageBubble key={`${message.role}-${index}`} message={message} />
      ))}
    </div>
  );
}
