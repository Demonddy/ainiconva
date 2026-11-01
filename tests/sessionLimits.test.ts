import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  assertAttachableFile,
  looksLikeImageBytes,
  MAX_MESSAGE_CHARS,
  sanitizeFilename,
} from "../src/lib/sessionLimits.ts";

describe("sessionLimits", () => {
  it("raises the stored message cap past 100k", () => {
    assert.ok(MAX_MESSAGE_CHARS > 100_000);
  });

  it("accepts png photos and generic binaries with safe names", () => {
    assert.equal(assertAttachableFile({ name: "poster.png", size: 1200, type: "image/png" }), "image/png");
    assert.equal(assertAttachableFile({ name: "notes.bin", size: 80, type: "application/octet-stream" }), "application/octet-stream");
    assert.equal(assertAttachableFile({ name: "poster.html", size: 400, type: "text/html" }), "text/html");
  });

  it("rejects executables and oversized files", () => {
    assert.throws(() => assertAttachableFile({ name: "setup.exe", size: 10, type: "application/octet-stream" }));
    assert.throws(() => assertAttachableFile({ name: "huge.png", size: 40 * 1024 * 1024, type: "image/png" }));
  });

  it("sanitizes upload names and recognizes PNG magic", () => {
    assert.equal(sanitizeFilename("..\\evil/poster (1).png"), "poster (1).png");
    assert.equal(looksLikeImageBytes(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0, 0, 0, 0, 0]), "image/png"), true);
    assert.equal(looksLikeImageBytes(new Uint8Array(12), "image/png"), false);
  });
});
