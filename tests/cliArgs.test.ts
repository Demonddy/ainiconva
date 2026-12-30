import assert from "node:assert/strict";
import { test } from "node:test";
import { parseAttachArgs, parseDeleteArgs, parseMergeArgs } from "../mcp/src/commands.ts";
import { flagValues } from "../mcp/src/config.ts";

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

test("parseAttachArgs reads session ref and repeated --file paths", () => {
  assert.deepEqual(parseAttachArgs(["sprint-notes", "--file", "poster.png", "--file", "brief.pdf"]), {
    ref: "sprint-notes",
    files: ["poster.png", "brief.pdf"],
  });
  assert.deepEqual(flagValues(["--attach", "a.png", "--attach", "b.pdf"], ["--attach"]), ["a.png", "b.pdf"]);
  assert.throws(() => parseAttachArgs(["only-id"]), /Usage: npx ainiconva attach/);
});

test("parseDeleteArgs requires a ref and detects --yes", () => {
  assert.deepEqual(parseDeleteArgs(["old-draft", "--yes"]), { ref: "old-draft", yes: true });
  assert.deepEqual(parseDeleteArgs(["--yes", "old-draft"]), { ref: "old-draft", yes: true });
  assert.equal(parseDeleteArgs(["old-draft"]).yes, false);
  assert.throws(() => parseDeleteArgs(["--yes"]), /Usage: npx ainiconva delete/);
});
