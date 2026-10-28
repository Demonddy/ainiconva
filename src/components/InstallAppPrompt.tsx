import { Download, Share, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { BrandMark } from "./BrandMark";
import { usePwaInstall } from "../hooks/usePwaInstall";

export function InstallAppPrompt() {
  const { t } = useTranslation();
  const { offer, platform, canNativeInstall, install, dismiss, later } = usePwaInstall({ autoOffer: true });

  if (!offer) return null;

  const how = t(`install.how.${platform}`);

  async function onInstall() {
    if (canNativeInstall) {
      await install();
      return;
    }
    later();
  }

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center p-3 sm:p-4"
      role="dialog"
      aria-labelledby="ainiconva-install-title"
    >
      <div className="pointer-events-auto glass-strong sheet-up flex w-full max-w-lg flex-col gap-3 rounded-2xl p-4 shadow-lg sm:flex-row sm:items-start">
        <BrandMark className="h-11 w-11 shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h2 id="ainiconva-install-title" className="text-sm font-semibold">
              {t("install.title")}
            </h2>
            <button
              type="button"
              className="rounded-full p-1 text-white/55 hover:bg-white/10 hover:text-white"
              aria-label={t("common.close")}
              onClick={() => dismiss(30)}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-1 text-sm leading-relaxed text-white/70">{t("install.body")}</p>
          <p className="mt-2 text-xs leading-relaxed text-white/50">{how}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {canNativeInstall ? (
              <button
                type="button"
                className="glass-strong inline-flex items-center rounded-full px-4 py-2 text-sm font-medium"
                onClick={() => void onInstall()}
              >
                <Download className="me-1.5 h-3.5 w-3.5" />
                {t("install.cta")}
              </button>
            ) : (
              <span className="inline-flex items-center rounded-full bg-white/10 px-3 py-1.5 text-xs text-white/70">
                <Share className="me-1.5 h-3.5 w-3.5" />
                {t("install.manual")}
              </span>
            )}
            <button type="button" className="rounded-full px-3 py-2 text-sm text-white/55 hover:text-white" onClick={later}>
              {t("install.later")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
