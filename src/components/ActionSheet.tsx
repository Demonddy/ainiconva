import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";

type Props = {
  open: boolean;
  title?: string;
  onClose: () => void;
  children: ReactNode;
};

export function ActionSheet({ open, title, onClose, children }: Props) {
  const { t } = useTranslation();
  const [mobile, setMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const apply = () => setMobile(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    if (!open || !mobile) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, mobile, onClose]);

  if (!open || !mobile) return null;

  return (
    <div className="fixed inset-0 z-50">
      <button
        type="button"
        className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
        aria-label={t("common.close")}
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title ?? t("common.actions")}
        className="sheet-up safe-bottom glass absolute inset-x-0 bottom-0 rounded-t-[28px] border border-white/20 border-b-0 px-3 pb-2 pt-2 shadow-[0_-12px_40px_rgba(0,0,0,0.45)]"
      >
        <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-white/25" />
        <div className="mb-1 flex items-center justify-between px-1">
          {title ? <p className="text-sm font-medium text-white/80">{title}</p> : <span />}
          <button
            type="button"
            className="grid h-11 w-11 place-items-center rounded-2xl text-white/70 hover:bg-white/10"
            aria-label={t("common.close")}
            onClick={onClose}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex flex-col pb-1">{children}</div>
      </div>
    </div>
  );
}

export function ActionSheetItem({
  icon: Icon,
  label,
  onClick,
  disabled,
  danger,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      className={`flex min-h-12 w-full items-center gap-3 rounded-2xl px-3 text-start text-[15px] hover:bg-white/10 disabled:opacity-40 ${
        danger ? "text-rose-200" : "text-white"
      }`}
      onClick={onClick}
    >
      <Icon className="h-5 w-5 shrink-0 opacity-80" />
      {label}
    </button>
  );
}
