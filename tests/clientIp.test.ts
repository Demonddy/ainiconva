import assert from "node:assert/strict";
import { test } from "node:test";
import { clientIpFromHeaders } from "../supabase/functions/mcp-api/clientIp.ts";

test("rate-limit IP ignores a spoofed prefix and uses the platform hop", () => {
  const headers = new Headers({
    "x-forwarded-for": "203.0.113.9, 198.51.100.20",
    "x-real-ip": "198.51.100.20",
  });
  assert.equal(clientIpFromHeaders(headers), "198.51.100.20");
});

test("rate-limit IP uses the last public forwarded hop when no platform header exists", () => {
  const headers = new Headers({
    "x-forwarded-for": "1.2.3.4, 10.0.0.8, 203.0.113.50",
  });
  assert.equal(clientIpFromHeaders(headers), "203.0.113.50");
});
