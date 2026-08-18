import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Link as LinkIcon } from "lucide-react";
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
  variant?: "toolbar" | "compact";
  showOpenChat?: boolean;
  children?: React.ReactNode;
  openChatClassName?: string;
}) {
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
        setError("Could not create a private share link");
        return;
      }
      setSecret(data);
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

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

  return (
    <div className="min-w-0">
      <div className="flex w-full flex-wrap items-center gap-2">
        <button
          type="button"
          className={`glass-strong rounded-full px-3 py-2 ${size} disabled:opacity-50`}
          disabled={!secret}
          onClick={(event) => void copy(event)}
        >
          <LinkIcon className="mr-1 inline h-4 w-4" />
          {copied ? "Copied URL" : "Copy URL"}
        </button>
        {children}
        {showOpenChat ? (
          <button
            type="button"
            className={`glass rounded-full px-3 py-2 ${size} ${openChatClassName}`}
            onClick={openChat}
          >
            Open chat
          </button>
        ) : null}
      </div>
      {hint ? (
        <p className="mt-2 text-xs text-white/55">
          You on the right, AI on the left. Treat the link like a password.
        </p>
      ) : null}
      {error ? <p className="mt-2 text-xs text-rose-200">{error}</p> : null}
    </div>
  );
}
