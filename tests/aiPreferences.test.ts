import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isLoopbackAiBaseUrl,
  isSafeAiBaseUrl,
  LOCAL_AI_DEFAULT_BASE,
  preferencesForStorage,
  providerBaseUrl,
  usesLocalAi,
} from "../src/lib/aiPreferences.ts";

test("loopback URLs are allowed only on localhost", () => {
  assert.equal(isLoopbackAiBaseUrl(LOCAL_AI_DEFAULT_BASE), true);
  assert.equal(isLoopbackAiBaseUrl("http://localhost:1234/v1"), true);
  assert.equal(isLoopbackAiBaseUrl("http://[::1]:11434/v1"), true);
  assert.equal(isLoopbackAiBaseUrl("https://127.0.0.1:11434/v1"), true);
  assert.equal(isLoopbackAiBaseUrl("http://192.168.1.10:11434/v1"), false);
  assert.equal(isLoopbackAiBaseUrl("http://10.0.0.5/v1"), false);
  assert.equal(isLoopbackAiBaseUrl("http://evil.example/v1"), false);
  assert.equal(isLoopbackAiBaseUrl("http://user:pass@127.0.0.1:11434/v1"), false);
});

test("cloud custom URLs stay public HTTPS", () => {
  assert.equal(isSafeAiBaseUrl("https://api.example.com/v1"), true);
  assert.equal(isSafeAiBaseUrl(LOCAL_AI_DEFAULT_BASE), false);
  assert.equal(isSafeAiBaseUrl("http://api.example.com/v1"), false);
  assert.equal(isSafeAiBaseUrl("https://127.0.0.1/v1"), false);
  assert.equal(isSafeAiBaseUrl("https://localhost/v1"), false);
});

test("provider API keys are not written to storage", () => {
  const stored = preferencesForStorage({
    provider: "openai",
    model: "gpt-4o-mini",
    apiKey: "sk-test-secret",
    baseUrl: "",
  });
  assert.equal(stored.apiKey, "");
  assert.equal(stored.model, "gpt-4o-mini");
  assert.equal(JSON.stringify(stored).includes("sk-test-secret"), false);
});

test("providerBaseUrl routes local vs cloud", () => {
  assert.equal(providerBaseUrl("local", ""), LOCAL_AI_DEFAULT_BASE);
  assert.equal(providerBaseUrl("local", "http://localhost:1234/v1"), "http://localhost:1234/v1");
  assert.equal(providerBaseUrl("local", "https://api.openai.com/v1"), "");
  assert.equal(providerBaseUrl("custom", "https://api.example.com/v1"), "https://api.example.com/v1");
  assert.equal(providerBaseUrl("custom", LOCAL_AI_DEFAULT_BASE), "");
  assert.equal(usesLocalAi({ provider: "local" }), true);
  assert.equal(usesLocalAi({ provider: "openai" }), false);
});
