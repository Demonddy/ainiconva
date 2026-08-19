import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, ChevronUp, Send } from "lucide-react";
import {
  loadAiPreferences,
  saveAiPreferences,
  type AiPreferences,
  type AiProvider,
} from "../lib/aiPreferences";

type Props = {
  busy?: boolean;
  onContinue: (prompt: string, prefs: AiPreferences) => void | Promise<void>;
};

const providers: { id: AiProvider; label: string }[] = [
  { id: "openai", label: "OpenAI" },
  { id: "openrouter", label: "OpenRouter" },
  { id: "xai", label: "xAI (Grok)" },
  { id: "custom", label: "Custom" },
];

function ProviderMenu({
  value,
  onChange,
}: {
  value: AiProvider;
  onChange: (id: AiProvider) => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const current = providers.find((p) => p.id === value) ?? providers[0];

  useEffect(() => {
    function onPointer(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div ref={rootRef} className="relative mt-1">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="listbox"
        className="flex min-h-11 w-full items-center justify-between rounded-xl border border-white/15 bg-white/8 px-3 py-2 text-left text-sm text-white outline-none hover:bg-white/12"
        onClick={() => setOpen((v) => !v)}
      >
        {current.label}
        <ChevronDown className={`h-4 w-4 text-white/55 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open ? (
        <ul
          className="glass-strong absolute bottom-[calc(100%+8px)] left-0 z-50 w-full overflow-hidden rounded-2xl p-1 shadow-[0_16px_40px_rgba(0,0,0,0.45)]"
          role="listbox"
        >
          {providers.map((provider) => {
            const selected = provider.id === value;
            return (
              <li key={provider.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  className={`flex min-h-11 w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm ${
                    selected ? "bg-white/16 text-white" : "text-white/80 hover:bg-white/10"
                  }`}
                  onClick={() => {
                    onChange(provider.id);
                    setOpen(false);
                  }}
                >
                  {provider.label}
                  {selected ? <Check className="h-3.5 w-3.5 text-sky-200" /> : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

export function ChatComposer({ busy, onContinue }: Props) {
  const [prompt, setPrompt] = useState("");
  const [prefs, setPrefs] = useState<AiPreferences>(() => loadAiPreferences());
  const [showKeys, setShowKeys] = useState(false);
  const textRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    saveAiPreferences(prefs);
  }, [prefs]);

  useEffect(() => {
    const el = textRef.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [prompt]);

  async function submit() {
    const text = prompt.trim();
    if (!text || busy) return;
    setPrompt("");
    await onContinue(text, prefs);
  }

  const providerLabel = providers.find((p) => p.id === prefs.provider)?.label ?? "OpenAI";

  return (
    <div className="safe-bottom shrink-0 overflow-visible border-t border-white/10 bg-[#070b18]/80 px-2 pt-2 backdrop-blur-xl md:bg-black/10 md:p-3">
      <div className="overflow-visible rounded-[22px] bg-white/8 ring-1 ring-white/12 md:glass-strong md:rounded-[28px] md:border md:border-white/15 md:bg-transparent md:p-2 md:shadow-[0_8px_32px_rgba(0,0,0,0.25)]">
        <button
          type="button"
          className="flex min-h-9 w-full items-center justify-between px-3 py-1.5 text-left text-[11px] text-white/50 hover:bg-white/5 md:mb-1 md:rounded-2xl md:px-3 md:py-2 md:text-xs md:text-white/60"
          onClick={() => setShowKeys((v) => !v)}
        >
          <span className="truncate">
            {providerLabel} · {prefs.model || "model"}
            {prefs.apiKey ? "" : " · add key"}
          </span>
          {showKeys ? <ChevronUp className="h-4 w-4 shrink-0" /> : <ChevronDown className="h-4 w-4 shrink-0" />}
        </button>

        {showKeys ? (
          <div className="mb-2 grid gap-2 overflow-visible border-b border-white/10 px-2 pb-3 sm:grid-cols-2">
            <div className="text-xs text-white/55">
              Provider
              <ProviderMenu
                value={prefs.provider}
                onChange={(provider) => setPrefs((p) => ({ ...p, provider }))}
              />
            </div>
            <label className="text-xs text-white/55">
              Model
              <input
                className="mt-1 min-h-11 w-full rounded-xl border border-white/15 bg-white/8 px-3 py-2 text-sm outline-none"
                placeholder="gpt-4o-mini"
                value={prefs.model}
                onChange={(e) => setPrefs((p) => ({ ...p, model: e.target.value }))}
              />
            </label>
            <label className="text-xs text-white/55 sm:col-span-2">
              API key (stored only in this browser)
              <input
                className="mt-1 min-h-11 w-full rounded-xl border border-white/15 bg-white/8 px-3 py-2 text-sm outline-none"
                type="password"
                placeholder="sk-…"
                value={prefs.apiKey}
                onChange={(e) => setPrefs((p) => ({ ...p, apiKey: e.target.value }))}
                autoComplete="off"
              />
            </label>
            {prefs.provider === "custom" ? (
              <label className="text-xs text-white/55 sm:col-span-2">
                Base URL
                <input
                  className="mt-1 min-h-11 w-full rounded-xl border border-white/15 bg-white/8 px-3 py-2 text-sm outline-none"
                  placeholder="https://api.example.com/v1"
                  value={prefs.baseUrl}
                  onChange={(e) => setPrefs((p) => ({ ...p, baseUrl: e.target.value }))}
                />
              </label>
            ) : null}
            <p className="text-[11px] leading-relaxed text-white/40 sm:col-span-2">
              Your API key stays in this browser and is sent only to generate the next reply.
            </p>
          </div>
        ) : null}

        <div className="flex items-end gap-1 px-1 pb-1">
          <textarea
            ref={textRef}
            className="max-h-36 min-h-[40px] flex-1 resize-none bg-transparent px-3 py-2.5 text-[16px] leading-snug outline-none placeholder:text-white/40 md:min-h-[52px] md:py-3 md:text-[15px] md:leading-relaxed"
            placeholder="Message…"
            rows={1}
            value={prompt}
            disabled={busy}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void submit();
              }
            }}
          />
          <button
            type="button"
            className="mb-0.5 grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sky-400/30 text-sky-50 ring-1 ring-sky-200/30 disabled:opacity-35"
            disabled={busy || !prompt.trim()}
            onClick={() => void submit()}
            aria-label="Send"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
