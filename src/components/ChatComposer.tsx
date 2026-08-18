import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, Send } from "lucide-react";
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

export function ChatComposer({ busy, onContinue }: Props) {
  const [prompt, setPrompt] = useState("");
  const [prefs, setPrefs] = useState<AiPreferences>(() => loadAiPreferences());
  const [showKeys, setShowKeys] = useState(false);

  useEffect(() => {
    saveAiPreferences(prefs);
  }, [prefs]);

  async function submit() {
    const text = prompt.trim();
    if (!text || busy) return;
    setPrompt("");
    await onContinue(text, prefs);
  }

  return (
    <div className="shrink-0 border-t border-white/10 bg-black/10 p-3 sm:p-4">
      <div className="glass-strong rounded-[28px] border border-white/15 p-2 shadow-[0_8px_32px_rgba(0,0,0,0.25)]">
        <button
          type="button"
          className="mb-2 flex w-full items-center justify-between rounded-2xl px-3 py-2 text-left text-xs text-white/60 hover:bg-white/5"
          onClick={() => setShowKeys((v) => !v)}
        >
          <span>
            {providers.find((p) => p.id === prefs.provider)?.label ?? "OpenAI"} · {prefs.model || "model"}
            {prefs.apiKey ? " · key saved locally" : " · add API key"}
          </span>
          {showKeys ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        {showKeys ? (
          <div className="mb-2 grid gap-2 border-b border-white/10 px-2 pb-3 sm:grid-cols-2">
            <label className="text-xs text-white/55">
              Provider
              <select
                className="mt-1 w-full rounded-xl border border-white/15 bg-white/8 px-3 py-2 text-sm outline-none"
                value={prefs.provider}
                onChange={(e) => setPrefs((p) => ({ ...p, provider: e.target.value as AiProvider }))}
              >
                {providers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs text-white/55">
              Model
              <input
                className="mt-1 w-full rounded-xl border border-white/15 bg-white/8 px-3 py-2 text-sm outline-none"
                placeholder="gpt-4o-mini"
                value={prefs.model}
                onChange={(e) => setPrefs((p) => ({ ...p, model: e.target.value }))}
              />
            </label>
            <label className="text-xs text-white/55 sm:col-span-2">
              API key (stored only in this browser)
              <input
                className="mt-1 w-full rounded-xl border border-white/15 bg-white/8 px-3 py-2 text-sm outline-none"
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
                  className="mt-1 w-full rounded-xl border border-white/15 bg-white/8 px-3 py-2 text-sm outline-none"
                  placeholder="https://api.example.com/v1"
                  value={prefs.baseUrl}
                  onChange={(e) => setPrefs((p) => ({ ...p, baseUrl: e.target.value }))}
                />
              </label>
            ) : null}
          </div>
        ) : null}

        <div className="flex items-end gap-2 px-1 pb-1">
          <textarea
            className="max-h-40 min-h-[52px] flex-1 resize-none bg-transparent px-3 py-3 text-[15px] leading-relaxed outline-none placeholder:text-white/40"
            placeholder="Message your model to continue this session…"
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
            className="mb-1 grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sky-400/25 text-sky-100 ring-1 ring-sky-200/30 disabled:opacity-40"
            disabled={busy || !prompt.trim()}
            onClick={() => void submit()}
            aria-label="Continue chat"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
      <p className="mt-2 px-1 text-[11px] text-white/45">
        Your API key stays in this browser and is sent only to generate the next reply.
      </p>
    </div>
  );
}
