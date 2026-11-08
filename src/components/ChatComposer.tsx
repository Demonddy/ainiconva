import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, ChevronUp, Paperclip, Send, X } from "lucide-react";
import { assertAttachableFile, isImageMime, MAX_FILES_PER_MESSAGE, MAX_MESSAGE_CHARS, normalizeMime, SESSION_FILE_ACCEPT } from "../lib/sessionLimits";
import { useTranslation } from "react-i18next";
import {
  isLoopbackAiBaseUrl,
  isSafeAiBaseUrl,
  loadAiPreferences,
  LOCAL_AI_DEFAULT_BASE,
  LOCAL_AI_DEFAULT_MODEL,
  saveAiPreferences,
  type AiPreferences,
  type AiProvider,
} from "../lib/aiPreferences";

type Props = {
  busy?: boolean;
  onContinue: (prompt: string, prefs: AiPreferences, files: File[]) => void | Promise<void>;
};

const providerIds: AiProvider[] = ["openai", "openrouter", "xai", "custom", "local"];

function isDraftValid(prefs: AiPreferences) {
  if (!prefs.model.trim()) return false;
  if (prefs.provider === "local") return isLoopbackAiBaseUrl(prefs.baseUrl || LOCAL_AI_DEFAULT_BASE);
  if (!prefs.apiKey.trim()) return false;
  if (prefs.provider === "custom" && !isSafeAiBaseUrl(prefs.baseUrl)) return false;
  return true;
}

function ProviderSelector({
  value,
  onChange,
}: {
  value: AiProvider;
  onChange: (id: AiProvider) => void;
}) {
  const { t } = useTranslation();

  return (
    <div className="mt-1.5 grid grid-cols-2 gap-1.5" role="radiogroup" aria-label={t("composer.provider")}>
      {providerIds.map((provider) => {
        const selected = provider === value;
        return (
          <button
            key={provider}
            type="button"
            role="radio"
            aria-checked={selected}
            className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl border px-2 py-2.5 text-sm font-medium transition ${
              selected
                ? "border-sky-300/50 bg-sky-400/20 text-white shadow-[inset_0_0_0_1px_rgba(125,211,252,0.25)]"
                : "border-white/15 bg-white/8 text-white/75 hover:border-white/25 hover:bg-white/12"
            }`}
            onClick={() => onChange(provider)}
          >
            {selected ? <Check className="h-3.5 w-3.5 shrink-0 text-sky-200" /> : null}
            <span className="truncate">{t(`composer.providers.${provider}`)}</span>
          </button>
        );
      })}
    </div>
  );
}

export function ChatComposer({ busy, onContinue }: Props) {
  const { t } = useTranslation();
  const [prompt, setPrompt] = useState("");
  const [prefs, setPrefs] = useState<AiPreferences>(() => loadAiPreferences());
  const [draft, setDraft] = useState<AiPreferences>(() => loadAiPreferences());
  const [showKeys, setShowKeys] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const el = textRef.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [prompt]);

  function openKeys() {
    setDraft({ ...prefs });
    setShowKeys(true);
  }

  function saveDraft() {
    if (!isDraftValid(draft)) return;
    const next: AiPreferences = {
      ...draft,
      model: draft.model.trim(),
      apiKey: draft.apiKey.trim(),
      baseUrl:
        draft.baseUrl.trim() || (draft.provider === "local" ? LOCAL_AI_DEFAULT_BASE : ""),
    };
    setPrefs(next);
    saveAiPreferences(next);
    setShowKeys(false);
  }

  function addFiles(list: FileList | File[] | null) {
    if (!list) return;
    setFileError(null);
    const next = [...files];
    for (const file of Array.from(list)) {
      try {
        assertAttachableFile(file);
      } catch {
        setFileError(t("errors.fileTypeBlocked"));
        continue;
      }
      if (next.length >= MAX_FILES_PER_MESSAGE) {
        setFileError(t("errors.tooManyFiles"));
        break;
      }
      next.push(file);
    }
    setFiles(next);
  }

  async function submit() {
    const text = prompt.trim().slice(0, MAX_MESSAGE_CHARS);
    if ((!text && !files.length) || busy) return;
    const outgoing = files;
    setPrompt("");
    setFiles([]);
    await onContinue(text, prefs, outgoing);
  }

  const providerLabel = t(`composer.providers.${prefs.provider}`);
  const canSave = isDraftValid(draft);

  return (
    <div className="safe-bottom shrink-0 overflow-visible border-t border-white/10 bg-[#070b18]/80 px-2 pt-2 backdrop-blur-xl md:bg-black/10 md:p-3">
      <div className="flex flex-col gap-2">
      <div className="overflow-visible rounded-2xl border border-sky-200/25 bg-sky-400/10">
        <button
          type="button"
          className="flex min-h-11 w-full items-center gap-2 rounded-2xl px-2.5 py-2 text-start text-xs text-white/85 hover:bg-white/5 md:px-3"
          aria-expanded={showKeys}
          onClick={() => (showKeys ? setShowKeys(false) : openKeys())}
        >
          <span className="shrink-0 rounded-full bg-sky-300/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-sky-100">
            {t("composer.model")}
          </span>
          <span className="min-w-0 flex-1 truncate">
            {providerLabel} · {prefs.model || t("composer.modelFallback")}
            {prefs.apiKey ? "" : ` · ${t("composer.addKey")}`}
          </span>
          {showKeys ? <ChevronUp className="h-4 w-4 shrink-0" /> : <ChevronDown className="h-4 w-4 shrink-0" />}
        </button>

        {showKeys ? (
          <div className="grid gap-3 overflow-visible border-t border-white/10 px-3 py-3 sm:grid-cols-2">
            <div className="text-xs text-white/55 sm:col-span-2">
              {t("composer.provider")}
              <ProviderSelector
                value={draft.provider}
                onChange={(provider) =>
                  setDraft((p) => ({
                    ...p,
                    provider,
                    ...(provider === "local"
                      ? {
                          baseUrl: p.baseUrl.trim() && isLoopbackAiBaseUrl(p.baseUrl) ? p.baseUrl : LOCAL_AI_DEFAULT_BASE,
                          model: p.model.trim() || LOCAL_AI_DEFAULT_MODEL,
                        }
                      : {}),
                  }))
                }
              />
            </div>
            <label className="text-xs text-white/55">
              {t("composer.model")}
              <input
                className="mt-1 min-h-11 w-full rounded-xl border border-white/15 bg-white/8 px-3 py-2 text-sm outline-none"
                placeholder="gpt-4o-mini"
                value={draft.model}
                onChange={(e) => setDraft((p) => ({ ...p, model: e.target.value }))}
              />
            </label>
            {draft.provider === "local" ? null : (
            <label className="text-xs text-white/55">
              {t("composer.apiKey")}
              <input
                className="mt-1 min-h-11 w-full rounded-xl border border-white/15 bg-white/8 px-3 py-2 text-sm outline-none"
                type="password"
                placeholder="sk-…"
                value={draft.apiKey}
                onChange={(e) => setDraft((p) => ({ ...p, apiKey: e.target.value }))}
                autoComplete="off"
              />
            </label>
            )}
            {draft.provider === "custom" || draft.provider === "local" ? (
              <label className="text-xs text-white/55 sm:col-span-2">
                {t("composer.baseUrl")}
                <input
                  className="mt-1 min-h-11 w-full rounded-xl border border-white/15 bg-white/8 px-3 py-2 text-sm outline-none"
                  placeholder={draft.provider === "local" ? LOCAL_AI_DEFAULT_BASE : "https://api.example.com/v1"}
                  value={draft.baseUrl}
                  onChange={(e) => setDraft((p) => ({ ...p, baseUrl: e.target.value }))}
                />
              </label>
            ) : null}
            <p className="text-[11px] leading-relaxed text-white/40 sm:col-span-2">
              {t(draft.provider === "local" ? "composer.localHint" : "composer.hint")}
            </p>
            <button
              type="button"
              className="glass-strong flex min-h-11 w-full items-center justify-center rounded-xl px-4 py-2.5 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-40 sm:col-span-2"
              disabled={!canSave}
              onClick={saveDraft}
            >
              {t("composer.save")}
            </button>
          </div>
        ) : null}
      </div>

      <div className="glass-strong overflow-visible rounded-[22px] border border-white/15 p-2 md:rounded-[28px]">
        {files.length ? (
          <div className="flex flex-wrap gap-2 px-2 pb-2">
            {files.map((file, index) => {
              const mime = normalizeMime(file);
              const preview = isImageMime(mime) ? URL.createObjectURL(file) : null;
              return (
                <div key={`${file.name}-${index}`} className="relative overflow-hidden rounded-xl bg-white/10">
                  {preview ? (
                    <img src={preview} alt={file.name} className="h-16 w-16 object-cover" />
                  ) : (
                    <p className="max-w-[9rem] truncate px-2 py-3 text-[11px] text-white/75">{file.name}</p>
                  )}
                  <button
                    type="button"
                    className="absolute end-0.5 top-0.5 grid h-5 w-5 place-items-center rounded-full bg-black/60"
                    aria-label={t("common.close")}
                    onClick={() => setFiles((prev) => prev.filter((_, i) => i !== index))}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              );
            })}
          </div>
        ) : null}
        {fileError ? <p className="px-3 pb-1 text-[11px] text-rose-200">{fileError}</p> : null}

        <div
          className="flex items-end gap-1 px-1 pb-1"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            addFiles(e.dataTransfer.files);
          }}
        >
          <input
            ref={fileRef}
            className="hidden"
            type="file"
            multiple
            accept={SESSION_FILE_ACCEPT}
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            className="mb-0.5 grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-white/75 hover:bg-white/10"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
            aria-label={t("composer.attach")}
            title={t("composer.attach")}
          >
            <Paperclip className="h-4 w-4" />
          </button>
          <textarea
            ref={textRef}
            className="max-h-52 min-h-[40px] flex-1 resize-none bg-transparent px-3 py-2.5 text-[16px] leading-snug outline-none placeholder:text-white/40 md:min-h-[52px] md:py-3 md:text-[15px] md:leading-relaxed"
            placeholder={t("composer.placeholder")}
            rows={1}
            maxLength={MAX_MESSAGE_CHARS}
            value={prompt}
            disabled={busy}
            onChange={(e) => setPrompt(e.target.value)}
            onPaste={(e) => {
              if (e.clipboardData.files.length) addFiles(e.clipboardData.files);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void submit();
              }
            }}
          />
          <button
            type="button"
            className="mb-0.5 grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-sky-400/30 text-sky-50 ring-1 ring-sky-200/30 disabled:opacity-35"
            disabled={busy || (!prompt.trim() && !files.length)}
            onClick={() => void submit()}
            aria-label={t("composer.send")}
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
      </div>
    </div>
  );
}
