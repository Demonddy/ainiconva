import { useCallback, useEffect, useRef, useState } from "react";

const DISMISS_KEY = "ainiconva-update-dismissed";

function updateWaiting(registration: ServiceWorkerRegistration) {
  return Boolean(registration.waiting && navigator.serviceWorker.controller);
}

export function useAppUpdate() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    if (sessionStorage.getItem(DISMISS_KEY) === "1") return;

    let ignore = false;
    const seen = new WeakSet<ServiceWorkerRegistration>();

    const mark = (registration: ServiceWorkerRegistration) => {
      if (ignore) return;
      if (updateWaiting(registration)) setReady(true);
    };

    const track = (registration: ServiceWorkerRegistration) => {
      if (seen.has(registration)) {
        mark(registration);
        return;
      }
      seen.add(registration);
      mark(registration);
      registration.addEventListener("updatefound", () => {
        const installing = registration.installing;
        if (!installing) return;
        installing.addEventListener("statechange", () => {
          if (installing.state !== "installed") return;
          mark(registration);
          window.setTimeout(() => mark(registration), 0);
        });
      });
    };

    const check = () => {
      void navigator.serviceWorker.getRegistration().then((registration) => {
        if (!registration) return;
        track(registration);
        void registration.update();
      });
    };

    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === "UPDATE_READY" && navigator.serviceWorker.controller) setReady(true);
    };
    navigator.serviceWorker.addEventListener("message", onMessage);

    check();
    const onVisible = () => {
      if (document.visibilityState === "visible") check();
    };
    window.addEventListener("load", check);
    document.addEventListener("visibilitychange", onVisible);
    const timer = window.setInterval(check, 60 * 60 * 1000);

    return () => {
      ignore = true;
      window.removeEventListener("load", check);
      document.removeEventListener("visibilitychange", onVisible);
      navigator.serviceWorker.removeEventListener("message", onMessage);
      window.clearInterval(timer);
    };
  }, []);

  const dismiss = useCallback(() => {
    sessionStorage.setItem(DISMISS_KEY, "1");
    setReady(false);
  }, []);

  const updating = useRef(false);

  const update = useCallback(() => {
    if (updating.current) return;
    updating.current = true;
    void navigator.serviceWorker.getRegistration().then((registration) => {
      const waiting = registration?.waiting;
      if (!waiting) {
        updating.current = false;
        return;
      }
      let reloading = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (reloading) return;
        reloading = true;
        window.location.reload();
      });
      waiting.postMessage({ type: "SKIP_WAITING" });
    });
  }, []);

  return { ready, update, dismiss };
}
