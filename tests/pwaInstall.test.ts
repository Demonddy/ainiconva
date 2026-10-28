import assert from "node:assert/strict";
import { test } from "node:test";
import {
  detectInstallPlatform,
  getVisitCount,
  isStandaloneDisplay,
  recordAppVisit,
  shouldOfferInstall,
  VISIT_COUNT_KEY,
  VISIT_SESSION_KEY,
} from "../src/lib/pwaInstall.ts";

function memoryStorage(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    getItem: (key: string) => (key in data ? data[key] : null),
    setItem: (key: string, value: string) => {
      data[key] = value;
    },
    data,
  };
}

test("counts one visit per browser session", () => {
  const persistent = memoryStorage();
  const session = memoryStorage();
  assert.equal(recordAppVisit(persistent, session), 1);
  assert.equal(recordAppVisit(persistent, session), 1);
  const nextSession = memoryStorage();
  assert.equal(recordAppVisit(persistent, nextSession), 2);
  assert.equal(getVisitCount(persistent), 2);
  assert.equal(session.data[VISIT_SESSION_KEY], "1");
  assert.equal(persistent.data[VISIT_COUNT_KEY], "2");
});

test("offers install after two visits and not when already installed", () => {
  assert.equal(
    shouldOfferInstall({ visitCount: 1, standalone: false, dismissedUntil: 0, now: 10 }),
    false,
  );
  assert.equal(
    shouldOfferInstall({ visitCount: 2, standalone: false, dismissedUntil: 0, now: 10 }),
    true,
  );
  assert.equal(
    shouldOfferInstall({ visitCount: 5, standalone: true, dismissedUntil: 0, now: 10 }),
    false,
  );
  assert.equal(
    shouldOfferInstall({ visitCount: 5, standalone: false, dismissedUntil: 20, now: 10 }),
    false,
  );
});

test("detects iOS, Android, and Mac install surfaces", () => {
  assert.equal(detectInstallPlatform("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)"), "ios");
  assert.equal(detectInstallPlatform("Mozilla/5.0 (Linux; Android 14)"), "android");
  assert.equal(detectInstallPlatform("Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0)", 0), "mac");
  assert.equal(detectInstallPlatform("Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0)", 5), "ios");
  assert.equal(detectInstallPlatform("Mozilla/5.0 (Windows NT 10.0; Win64; x64)"), "windows");
});

test("treats standalone display mode as already installed", () => {
  assert.equal(
    isStandaloneDisplay({
      matchMedia: (q) => ({ matches: q.includes("standalone") }),
      navigator: {},
      document: { referrer: "" },
    }),
    true,
  );
  assert.equal(
    isStandaloneDisplay({
      navigator: { standalone: true },
      document: { referrer: "" },
    }),
    true,
  );
});
