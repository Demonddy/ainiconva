import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { hasSessionCapability, isPublicSessionPath } from "../worker/session-proxy.ts";

describe("public session proxy paths", () => {
  it("matches capability session and file URLs", () => {
    assert.equal(isPublicSessionPath("/session/deb3c6a0-c8f7-482e-8bdd-225f07219f76"), true);
    assert.equal(isPublicSessionPath("/file/deb3c6a0-c8f7-482e-8bdd-225f07219f76"), true);
    assert.equal(isPublicSessionPath("/session/not-a-uuid"), false);
    assert.equal(isPublicSessionPath("/chat/deb3c6a0-c8f7-482e-8bdd-225f07219f76"), false);
  });

  it("requires a share or write secret", () => {
    assert.equal(hasSessionCapability(new URL("https://ainiconva.com/session/deb3c6a0-c8f7-482e-8bdd-225f07219f76?w=abc")), true);
    assert.equal(hasSessionCapability(new URL("https://ainiconva.com/session/deb3c6a0-c8f7-482e-8bdd-225f07219f76?s=abc")), true);
    assert.equal(hasSessionCapability(new URL("https://ainiconva.com/session/deb3c6a0-c8f7-482e-8bdd-225f07219f76")), false);
  });
});
