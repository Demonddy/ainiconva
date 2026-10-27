import assert from "node:assert/strict";
import { test } from "node:test";
import { assertStrongPassword, isStrongPassword, passwordRules } from "../src/lib/passwordPolicy.ts";

test("rejects short and common passwords", () => {
  assert.equal(isStrongPassword("Short1!"), false);
  assert.equal(isStrongPassword("password123"), false);
  assert.equal(isStrongPassword("Password1234"), false);
  assert.equal(isStrongPassword("AAAAAAAAAAAA"), false);
});

test("rejects passwords that embed the email local part", () => {
  assert.equal(isStrongPassword("Alexandra1!xx", "alexandra@example.com"), false);
});

test("accepts a strong unique password", () => {
  assert.equal(isStrongPassword("Tr0ub4dor&3-cloud"), true);
  assert.equal(passwordRules("Tr0ub4dor&3-cloud").every((rule) => rule.ok), true);
  assert.doesNotThrow(() => assertStrongPassword("Tr0ub4dor&3-cloud"));
});

test("assertStrongPassword throws on weak input", () => {
  assert.throws(() => assertStrongPassword("password"), { name: "WeakPasswordError" });
});
