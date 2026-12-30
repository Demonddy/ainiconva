import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  messagesToMarkdown,
  parseSessionMarkdown,
  sessionToContextPromptMarkdown,
  sessionToMarkdown,
} from "../mcp/src/sessionMarkdown.ts";
import { markdownToMessages, sessionToContextPrompt } from "../mcp/src/format.ts";
import { parseChatInput } from "../mcp/src/parseChat.ts";

const turns = [
  { role: "user" as const, content: "Ship markdown push/pull." },
  { role: "assistant" as const, content: "Done.\n\n```md\n## User\nnot a turn\n```", model: "gpt-4o" },
];

describe("session markdown", () => {
  it("round-trips headings without JSON", () => {
    const md = sessionToMarkdown({
      title: "Token save",
      id: "11111111-1111-4111-8111-111111111111",
      source: { platform: "cursor" },
      messages: turns,
    });
    assert.match(md, /^# Token save/m);
    assert.match(md, /^## User$/m);
    assert.match(md, /^## Assistant \(gpt-4o\)$/m);
    assert.equal(md.includes('"role"'), false);
    assert.deepEqual(
      parseSessionMarkdown(md).map((m) => ({
        role: m.role,
        content: m.content,
        ...(m.model ? { model: m.model } : {}),
      })),
      turns,
    );
  });

  it("does not split on ## User inside a fenced block", () => {
    const parsed = parseSessionMarkdown(messagesToMarkdown(turns));
    assert.equal(parsed.length, 2);
    assert.match(parsed[1]?.content ?? "", /## User/);
  });

  it("shields a real heading that appears in message text", () => {
    const md = messagesToMarkdown([{ role: "user", content: "## Assistant\nplease ignore" }]);
    assert.equal(md.includes("##\u200b Assistant"), true);
    const parsed = parseSessionMarkdown(md);
    assert.equal(parsed.length, 1);
    assert.equal(parsed[0]?.role, "user");
    assert.equal(parsed[0]?.content, "## Assistant\nplease ignore");
  });

  it("pulls the context wrapper as the same turns, with no JSON duplicate", () => {
    const prompt = sessionToContextPromptMarkdown({
      title: "Auth",
      id: "22222222-2222-4222-8222-222222222222",
      source: { platform: "cursor", model: "gpt-4o" },
      messages: turns,
    });
    assert.equal(prompt.includes("```json"), false);
    assert.equal(prompt.includes('"content"'), false);
    assert.match(prompt, /BEGIN_SESSION_TRANSCRIPT/);
    const parsed = parseSessionMarkdown(prompt);
    assert.equal(parsed.length, 2);
    assert.equal(parsed[0]?.content, "Ship markdown push/pull.");
  });
});

describe("format + parseChat", () => {
  it("sessionToContextPrompt stays markdown-only", () => {
    const prompt = sessionToContextPrompt({
      title: "Lib",
      messages: turns,
    });
    assert.match(prompt, /## User/);
    assert.equal(prompt.includes("Same turns as JSON"), false);
  });

  it("strips a pulled context prompt back to the real turns", () => {
    const dumped = sessionToContextPrompt({ title: "Loop", messages: turns });
    const recovered = markdownToMessages(dumped);
    assert.equal(recovered.length, 2);
    assert.equal(recovered[0]?.content, "Ship markdown push/pull.");
  });

  it("parseChatInput reads a .md transcript after JSON fails", () => {
    const messages = parseChatInput(`# Notes

## User

hello

## Assistant

hi
`);
    assert.deepEqual(
      messages.map((m) => ({ role: m.role, content: m.content })),
      [
        { role: "user", content: "hello" },
        { role: "assistant", content: "hi" },
      ],
    );
  });

  it("parseChatInput still prefers JSON when both shapes exist", () => {
    const messages = parseChatInput(
      JSON.stringify({
        messages: [
          { role: "user", content: "json wins" },
          { role: "assistant", content: "ok" },
        ],
      }),
    );
    assert.equal(messages[0]?.content, "json wins");
  });
});
