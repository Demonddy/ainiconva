import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolveMfaGateFallback, resolveMfaGateFromAal } from "../src/lib/mfaGate.ts";

describe("resolveMfaGateFromAal", () => {
  it("allows access when only password (aal1)", () => {
    assert.equal(resolveMfaGateFromAal({ currentLevel: "aal1", nextLevel: "aal1" }), "ok");
  });

  it("requires challenge when MFA enrolled but session not verified", () => {
    assert.equal(resolveMfaGateFromAal({ currentLevel: "aal1", nextLevel: "aal2" }), "challenge");
  });

  it("allows access after MFA verified this session", () => {
    assert.equal(resolveMfaGateFromAal({ currentLevel: "aal2", nextLevel: "aal2" }), "ok");
  });
});

describe("resolveMfaGateFallback", () => {
  it("challenges only when a verified factor exists", () => {
    assert.equal(resolveMfaGateFallback(false), "ok");
    assert.equal(resolveMfaGateFallback(true), "challenge");
  });
});
