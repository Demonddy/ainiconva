import assert from "node:assert/strict";
import { test } from "node:test";
import { parseDeleteArgs, parseMergeArgs } from "../mcp/src/commands.ts";

test("parseMergeArgs reads two session refs and optional title", () => {
  assert.deepEqual(parseMergeArgs(["Part 1", "Part 2"]), {
    source: "Part 1",
    target: "Part 2",
    title: "Merged session",
  });
  assert.deepEqual(parseMergeArgs(["aaa", "bbb", "--title", "Sprint notes"]), {
    source: "aaa",
    target: "bbb",
    title: "Sprint notes",
  });
  assert.deepEqual(parseMergeArgs(["left", "right", "Combined", "thread"]), {
    source: "left",
    target: "right",
    title: "Combined thread",
  });
  assert.throws(() => parseMergeArgs(["only-one"]), /Usage: npx ainiconva merge/);
});

test("parseDeleteArgs requires a ref and detects --yes", () => {
  assert.deepEqual(parseDeleteArgs(["old-draft", "--yes"]), { ref: "old-draft", yes: true });
  assert.deepEqual(parseDeleteArgs(["--yes", "old-draft"]), { ref: "old-draft", yes: true });
  assert.equal(parseDeleteArgs(["old-draft"]).yes, false);
  assert.throws(() => parseDeleteArgs(["--yes"]), /Usage: npx ainiconva delete/);
});
