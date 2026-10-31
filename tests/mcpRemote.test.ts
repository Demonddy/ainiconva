import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildMcpClientConfigs, mcpAuthBlock } from "../src/lib/mcpRemote.ts";

describe("mcpAuthBlock", () => {
  it("omits auth when client id is empty", () => {
    assert.equal(mcpAuthBlock({ clientId: "  ", clientSecret: "secret" }), undefined);
    assert.equal(mcpAuthBlock(undefined), undefined);
  });

  it("includes secret only when both are set", () => {
    assert.deepEqual(mcpAuthBlock({ clientId: "abc" }), { CLIENT_ID: "abc" });
    assert.deepEqual(mcpAuthBlock({ clientId: "abc", clientSecret: "s3" }), {
      CLIENT_ID: "abc",
      CLIENT_SECRET: "s3",
    });
  });
});

describe("buildMcpClientConfigs", () => {
  it("keeps URL-only snippets when credentials are omitted", () => {
    const cursor = buildMcpClientConfigs("https://ainiconva.com/mcp", "https://ainiconva.com").find(
      (c) => c.id === "cursor",
    );
    assert.ok(cursor);
    assert.equal(cursor.snippet.includes("CLIENT_ID"), false);
    assert.ok(cursor.snippet.includes("https://ainiconva.com/mcp"));
  });

  it("adds Cursor-style auth when the user supplies a client id", () => {
    const cursor = buildMcpClientConfigs("https://ainiconva.com/mcp", "https://ainiconva.com", {
      clientId: "cid",
      clientSecret: "csec",
    }).find((c) => c.id === "cursor");
    assert.ok(cursor);
    const parsed = JSON.parse(cursor.snippet) as {
      mcpServers: { ainiconva: { auth?: { CLIENT_ID: string; CLIENT_SECRET?: string } } };
    };
    assert.deepEqual(parsed.mcpServers.ainiconva.auth, { CLIENT_ID: "cid", CLIENT_SECRET: "csec" });
  });
});
