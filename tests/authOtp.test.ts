import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isReauthRequired,
  isSafeNextPath,
  parseEmailOtpType,
  readAuthSearchParams,
} from "../src/lib/authOtpParse.ts";

test("parses supported email OTP types", () => {
  assert.equal(parseEmailOtpType("signup"), "signup");
  assert.equal(parseEmailOtpType("invite"), "invite");
  assert.equal(parseEmailOtpType("magiclink"), "magiclink");
  assert.equal(parseEmailOtpType("recovery"), "recovery");
  assert.equal(parseEmailOtpType("email_change"), "email_change");
  assert.equal(parseEmailOtpType("email"), "email");
  assert.equal(parseEmailOtpType("password"), null);
  assert.equal(parseEmailOtpType(""), null);
});

test("reads token hash and type from auth search params", () => {
  const parsed = readAuthSearchParams("token_hash=abc&type=signup&email=a%40b.com");
  assert.equal(parsed.tokenHash, "abc");
  assert.equal(parsed.type, "signup");
  assert.equal(parsed.email, "a@b.com");
});

test("allows only same-origin next paths", () => {
  assert.equal(isSafeNextPath("/profile"), "/profile");
  assert.equal(isSafeNextPath("/connect/mcp?st=abc"), "/connect/mcp?st=abc");
  assert.equal(isSafeNextPath("//evil.example"), null);
  assert.equal(isSafeNextPath("https://evil.example"), null);
  assert.equal(isSafeNextPath("/\\evil.example"), null);
  assert.equal(isSafeNextPath("/\tevil.example"), null);
  assert.equal(isSafeNextPath("profile"), null);
});

test("detects reauthentication errors", () => {
  assert.equal(isReauthRequired({ code: "reauthentication_needed", message: "x" }), true);
  assert.equal(isReauthRequired({ message: "Please reauthenticate" }), true);
  assert.equal(isReauthRequired({ message: "Invalid login" }), false);
});
