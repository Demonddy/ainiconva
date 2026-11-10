import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Link as LinkIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { sessionViewUrl } from "../lib/sessionUrl";
import { supabase } from "../lib/supabase";

export function CopySessionUrl({
  id,
  hint = true,
  variant = "toolbar",
  showOpenChat = variant === "toolbar",
  children,
  openChatClassName = "",
}: {
  id: string;
  hint?: boolean;
  variant?: "toolbar" | "compact" | "icon";
  showOpenChat?: boolean;
  children?: React.ReactNode;
  openChatClassName?: string;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const [secret, setSecret] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    void supabase.rpc("session_share_secret", { p_id: id }).then(({ data, error: rpcError }) => {
      if (cancelled) return;
      if (rpcError || typeof data !== "string" || !data) {
        setError(t("errors.couldNotShare"));
        return;
      }
      setSecret(data);
    });
    return () => {
      cancelled = true;
    };
  }, [id, t]);

  const viewUrl = secret ? sessionViewUrl(id, secret) : "";

  async function copy(event: React.MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (!viewUrl) return;
    await navigator.clipboard.writeText(viewUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  function openChat(event: React.MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    navigate(`/chat/${id}`);
  }
  const size = variant === "compact" ? "text-xs" : "text-sm";
  const iconOnly = variant === "icon";

  return (
    <div className={iconOnly ? "contents" : "min-w-0"}>
      <div className={iconOnly ? "contents" : "flex w-full flex-wrap items-center gap-2"}>
        <button
          type="button"
          title={copied ? t("copyUrl.copied") : t("copyUrl.copy")}
          className={
            iconOnly
              ? "grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-black/30 text-white/80 hover:bg-white/10 disabled:opacity-50"
              : `glass-strong rounded-full px-3 py-2 ${size} disabled:opacity-50`
          }
          disabled={!secret}
          onClick={(event) => void copy(event)}
        >
          <LinkIcon className={iconOnly ? "h-4 w-4" : "me-1 inline h-4 w-4"} />
          {iconOnly ? null : copied ? t("copyUrl.copied") : t("copyUrl.copy")}
        </button>
        {children}
        {showOpenChat ? (
          <button
            type="button"
            className={`glass rounded-full px-3 py-2 ${size} ${openChatClassName}`}
            onClick={openChat}
          >
            {t("copyUrl.openChat")}
          </button>
        ) : null}
      </div>
      {hint ? <p className="mt-2 text-xs text-white/55">{t("copyUrl.hint")}</p> : null}
      {error ? <p className="mt-2 text-xs text-rose-200">{error}</p> : null}
    </div>
  );
}
