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
      className="popup-blur pointer-events-auto flex w-full max-w-xl flex-col gap-3 rounded-2xl p-4 text-sm text-white/80 sm:flex-row sm:items-center"
      role="dialog"
      aria-label={t("cookies.noticeAria")}
    >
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
  );
}
