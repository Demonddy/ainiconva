export const VISIT_COUNT_KEY = "ainiconva:visit-count";
export const VISIT_SESSION_KEY = "ainiconva:visit-session";
export const INSTALL_DISMISS_KEY = "ainiconva:install-dismissed-until";
export const MIN_VISITS_FOR_INSTALL = 2;

export type InstallPlatform = "ios" | "android" | "mac" | "windows" | "desktop";

export function isStandaloneDisplay(win: {
  matchMedia?: (q: string) => { matches: boolean };
  navigator: { standalone?: boolean };
  document: { referrer: string };
}): boolean {
  if (win.navigator.standalone === true) return true;
  if (win.matchMedia?.("(display-mode: standalone)").matches) return true;
  if (win.matchMedia?.("(display-mode: window-controls-overlay)").matches) return true;
  return win.document.referrer.startsWith("android-app://");
}

export function detectInstallPlatform(ua: string, maxTouchPoints = 0): InstallPlatform {
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && maxTouchPoints > 1)) return "ios";
  if (/Android/i.test(ua)) return "android";
  if (/Macintosh/i.test(ua)) return "mac";
  if (/Windows/i.test(ua)) return "windows";
  return "desktop";
}

export function getVisitCount(storage: Pick<Storage, "getItem">): number {
  const raw = Number(storage.getItem(VISIT_COUNT_KEY) ?? "0");
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 0;
}

export function recordAppVisit(
  persistent: Pick<Storage, "getItem" | "setItem">,
  session: Pick<Storage, "getItem" | "setItem">,
): number {
  if (session.getItem(VISIT_SESSION_KEY)) return getVisitCount(persistent);
  const next = getVisitCount(persistent) + 1;
  persistent.setItem(VISIT_COUNT_KEY, String(next));
  session.setItem(VISIT_SESSION_KEY, "1");
  return next;
}

export function shouldOfferInstall(input: {
  visitCount: number;
  standalone: boolean;
  dismissedUntil: number;
  now: number;
}): boolean {
  if (input.standalone) return false;
  if (input.dismissedUntil > input.now) return false;
  return input.visitCount >= MIN_VISITS_FOR_INSTALL;
}

export function dismissInstallForDays(
  storage: Pick<Storage, "setItem">,
  days: number,
  now = Date.now(),
) {
  storage.setItem(INSTALL_DISMISS_KEY, String(now + days * 24 * 60 * 60 * 1000));
}

export function readDismissedUntil(storage: Pick<Storage, "getItem">): number {
  const raw = Number(storage.getItem(INSTALL_DISMISS_KEY) ?? "0");
  return Number.isFinite(raw) ? raw : 0;
}
