import { AlertCircle, CheckCircle2, X } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useTranslation } from "react-i18next";
import { userFacingError } from "../lib/userFacingError";

type ToastKind = "success" | "error";

type ToastItem = {
  id: number;
  kind: ToastKind;
  message: string;
};

type ToastInput = {
  message: string;
  kind?: ToastKind;
  duration?: number;
};

type ToastContextValue = {
  showToast: (input: ToastInput) => number;
  showSuccess: (message: string, duration?: number) => number;
  showError: (err: unknown, fallbackKey?: string, duration?: number) => number;
  dismiss: (id: number) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

function ToastCard({ toast, onDismiss }: { toast: ToastItem; onDismiss: (id: number) => void }) {
  const { t } = useTranslation();
  const isError = toast.kind === "error";

  return (
    <div
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
      className={`toast-in glass-strong pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-2xl border px-4 py-3 shadow-[0_16px_40px_rgba(0,0,0,0.45)] ${
        isError
          ? "border-rose-300/35 bg-[rgba(36,12,22,0.92)] text-rose-50"
          : "border-emerald-300/35 bg-[rgba(10,28,22,0.92)] text-emerald-50"
      }`}
    >
      <div
        className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl ${
          isError ? "bg-rose-400/15 text-rose-100" : "bg-emerald-400/15 text-emerald-100"
        }`}
      >
        {isError ? <AlertCircle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
      </div>
      <div className="min-w-0 flex-1 pt-0.5">
        <p className="text-sm font-medium">
          {isError ? t("toast.errorTitle") : t("toast.successTitle")}
        </p>
        <p className="mt-0.5 text-sm leading-relaxed text-white/80">{toast.message}</p>
      </div>
      <button
        type="button"
        className="grid h-8 w-8 shrink-0 place-items-center rounded-xl text-white/55 hover:bg-white/10 hover:text-white"
        aria-label={t("toast.dismiss")}
        onClick={() => onDismiss(toast.id)}
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const idRef = useRef(0);
  const timers = useRef<Map<number, number>>(new Map());

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
    const timer = timers.current.get(id);
    if (timer) window.clearTimeout(timer);
    timers.current.delete(id);
  }, []);

  const showToast = useCallback(
    ({ message, kind = "success", duration }: ToastInput) => {
      const id = ++idRef.current;
      const toast: ToastItem = { id, kind, message };
      setToasts((prev) => [...prev.slice(-2), toast]);
      timers.current.set(
        id,
        window.setTimeout(() => dismiss(id), duration ?? (kind === "error" ? 6500 : 3200)),
      );
      return id;
    },
    [dismiss],
  );

  const showSuccess = useCallback(
    (message: string, duration?: number) => showToast({ message, kind: "success", duration }),
    [showToast],
  );

  const showError = useCallback(
    (err: unknown, fallbackKey = "errors.serverUnavailable", duration?: number) =>
      showToast({
        message: userFacingError(err, fallbackKey),
        kind: "error",
        duration,
      }),
    [showToast],
  );

  const value = useMemo(
    () => ({ showToast, showSuccess, showError, dismiss }),
    [dismiss, showError, showSuccess, showToast],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-[max(12px,env(safe-area-inset-top))] z-[120] flex flex-col items-center gap-2 px-3">
        {toasts.map((toast) => (
          <ToastCard key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}
