import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { LegalNavLink } from "./LegalNavLink";

const STORAGE_KEY = "ainiconva:cookie-notice-v1";

export function CookieNotice() {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem(STORAGE_KEY)) setVisible(true);
    } catch {
      setVisible(true);
    }
  }, []);

  function dismiss() {
    try {
      localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      /* private mode */
    }
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center p-3 sm:p-4"
      role="dialog"
      aria-label={t("cookies.noticeAria")}
    >
      <div className="pointer-events-auto glass-strong flex max-w-xl flex-col gap-3 rounded-2xl p-4 text-sm text-white/80 shadow-lg sm:flex-row sm:items-center">
        <p className="flex-1 leading-relaxed">
          {t("cookies.noticeBody")}{" "}
          <LegalNavLink className="text-sky-200/90 underline-offset-2 hover:underline" path="/cookies">
            {t("nav.cookiePolicy")}
          </LegalNavLink>
          .
        </p>
        <button
          type="button"
          className="shrink-0 rounded-full bg-white/15 px-4 py-2 text-sm font-medium hover:bg-white/25"
          onClick={dismiss}
        >
          {t("cookies.noticeOk")}
        </button>
      </div>
    </div>
  );
}
