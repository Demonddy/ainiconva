import assert from "node:assert/strict";
import { test } from "node:test";
import { applySecurityHeaders, contentSecurityPolicy } from "../worker/securityHeaders.ts";
import { uploadCors } from "../worker/session-upload.ts";

test("HTML responses gain CSP and frame denial without replacing an existing policy", () => {
  const policy = contentSecurityPolicy("https://example.supabase.co");
  assert.match(policy, /connect-src 'self' https:\/\/example\.supabase\.co wss:\/\/example\.supabase\.co/);
  assert.match(policy, /media-src 'self' blob: https:\/\/\*\.supabase\.co https:\/\/example\.supabase\.co/);
  assert.doesNotMatch(policy, /(?:^|\s)https:(?:\s|;|$)/);
  const response = applySecurityHeaders(
    new Response("<html></html>", { headers: { "content-type": "text/html; charset=utf-8" } }),
    new Request("https://ainiconva.com/"),
    "https://example.supabase.co",
  );
  assert.equal(response.headers.get("x-frame-options"), "DENY");
  assert.equal(response.headers.get("content-security-policy"), policy);
  assert.match(response.headers.get("strict-transport-security") ?? "", /max-age=31536000/);
});

test("upload CORS echoes only known app origins", () => {
  const allowed = uploadCors(new Request("https://ainiconva.com/upload/x", { headers: { Origin: "https://ainiconva.com" } }));
  const denied = uploadCors(new Request("https://ainiconva.com/upload/x", { headers: { Origin: "https://evil.example" } }));
  assert.equal(allowed["Access-Control-Allow-Origin"], "https://ainiconva.com");
  assert.equal(denied["Access-Control-Allow-Origin"], undefined);
});
