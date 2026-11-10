export function registerServiceWorker() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  const host = window.location.hostname.toLowerCase();
  const allowed =
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "ainiconva.com" ||
    host === "www.ainiconva.com" ||
    host.endsWith(".ainiconva.com") ||
    host.endsWith(".workers.dev");
  if (!allowed) return;

  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {
      /* private mode or unsupported */
    });
  });
}
