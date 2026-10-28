import { useCallback, useEffect, useState } from "react";
import {
  detectInstallPlatform,
  dismissInstallForDays,
  isStandaloneDisplay,
  readDismissedUntil,
  recordAppVisit,
  shouldOfferInstall,
  type InstallPlatform,
} from "../lib/pwaInstall";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let listening = false;

function listenForNativePrompt() {
  if (listening || typeof window === "undefined") return;
  listening = true;
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    window.dispatchEvent(new Event("ainiconva:install-available"));
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
  });
}

export function usePwaInstall(options?: { autoOffer?: boolean }) {
  const autoOffer = options?.autoOffer ?? false;
  const [platform, setPlatform] = useState<InstallPlatform>("desktop");
  const [standalone, setStandalone] = useState(false);
  const [canNativeInstall, setCanNativeInstall] = useState(false);
  const [offer, setOffer] = useState(false);

  useEffect(() => {
    listenForNativePrompt();
    const win = window as Window & { navigator: Navigator & { standalone?: boolean } };
    setPlatform(detectInstallPlatform(win.navigator.userAgent, win.navigator.maxTouchPoints ?? 0));
    setStandalone(isStandaloneDisplay(win));
    setCanNativeInstall(Boolean(deferredPrompt));

    const onAvailable = () => setCanNativeInstall(true);
    window.addEventListener("ainiconva:install-available", onAvailable);
    return () => window.removeEventListener("ainiconva:install-available", onAvailable);
  }, []);

  useEffect(() => {
    if (!autoOffer || standalone) {
      setOffer(false);
      return;
    }
    try {
      const host = window.location.hostname.toLowerCase();
      if (/^(terms|privacy|cookies|support|legal)\./.test(host)) {
        setOffer(false);
        return;
      }
      const path = window.location.pathname;
      if (path.startsWith("/connect/mcp") || path.startsWith("/connect/cli") || path.startsWith("/auth/")) {
        setOffer(false);
        return;
      }
      const visits = recordAppVisit(localStorage, sessionStorage);
      const show = shouldOfferInstall({
        visitCount: visits,
        standalone,
        dismissedUntil: readDismissedUntil(localStorage),
        now: Date.now(),
      });
      if (!show) {
        setOffer(false);
        return;
      }
      const timer = window.setTimeout(() => setOffer(true), 1200);
      return () => window.clearTimeout(timer);
    } catch {
      setOffer(false);
    }
  }, [autoOffer, standalone]);

  const install = useCallback(async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    deferredPrompt = null;
    setCanNativeInstall(false);
    if (choice.outcome === "accepted") setOffer(false);
    return choice.outcome === "accepted";
  }, []);

  const dismiss = useCallback((days = 30) => {
    try {
      dismissInstallForDays(localStorage, days);
    } catch {
      /* private mode */
    }
    setOffer(false);
  }, []);

  const later = useCallback(() => setOffer(false), []);

  return { platform, standalone, canNativeInstall, offer, install, dismiss, later };
}
