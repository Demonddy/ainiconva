import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isExpiredOAuthStateMessage } from "../src/lib/mcpOAuthComplete.ts";
import { resolveOAuthStateLookup } from "../worker/mcp/oauth-utils.ts";

describe("isExpiredOAuthStateMessage", () => {
  it("matches the Worker error the finish page used to show raw", () => {
    assert.equal(isExpiredOAuthStateMessage("Invalid or expired state"), true);
    assert.equal(
      isExpiredOAuthStateMessage("Invalid or expired state. Start Connect again from your AI client."),
      true,
    );
    assert.equal(isExpiredOAuthStateMessage("Missing CSRF token in form data"), false);
  });
});

describe("resolveOAuthStateLookup", () => {
  it("prefers pending state so a first finish can still complete", () => {
    assert.deepEqual(resolveOAuthStateLookup('{"clientId":"x"}', "https://client/cb"), {
      kind: "pending",
      payload: '{"clientId":"x"}',
    });
  });

  it("returns the same redirect when finish already succeeded", () => {
    assert.deepEqual(resolveOAuthStateLookup(null, "https://client/cb?code=1"), {
      kind: "done",
      redirectTo: "https://client/cb?code=1",
    });
  });

  it("is missing only when both pending and done are gone", () => {
    assert.deepEqual(resolveOAuthStateLookup(null, null), { kind: "missing" });
  });
});
