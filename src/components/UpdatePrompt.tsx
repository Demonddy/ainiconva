import { RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { BrandMark } from "./BrandMark";
import { useAppUpdate } from "../hooks/useAppUpdate";

export function UpdatePrompt() {
  const { t } = useTranslation();
  const { ready, update, dismiss } = useAppUpdate();

  if (!ready) return null;

  return (
    <div
      className="popup-blur sheet-up pointer-events-auto flex w-full max-w-lg flex-col gap-3 rounded-2xl border border-emerald-300/25 p-4 sm:flex-row sm:items-start"
      role="dialog"
      aria-labelledby="ainiconva-update-title"
    >
      <BrandMark className="h-11 w-11 shrink-0" />
      <div className="min-w-0 flex-1">
        <h2 id="ainiconva-update-title" className="text-sm font-semibold">
          {t("update.title")}
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-white/70">{t("update.body")}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" className="btn-gradient inline-flex items-center rounded-full px-4 py-2 text-sm" onClick={update}>
            <RefreshCw className="me-1.5 h-3.5 w-3.5" />
            {t("update.cta")}
          </button>
          <button type="button" className="rounded-full px-3 py-2 text-sm text-white/55 hover:text-white" onClick={dismiss}>
            {t("update.later")}
          </button>
        </div>
      </div>
    </div>
  );
}
