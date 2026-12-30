import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  assertAttachableFile,
  downloadFileName,
  looksLikeImageBytes,
  MAX_MESSAGE_CHARS,
  safeHttpUrl,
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
    assert.equal(assertAttachableFile({ name: "voice.mp3", size: 40_000, type: "audio/mpeg" }), "audio/mpeg");
    assert.equal(assertAttachableFile({ name: "note.m4a", size: 80_000, type: "" }), "audio/mp4");
    assert.equal(
      assertAttachableFile({ name: "brief.docx", size: 8_000, type: "" }),
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    );
    assert.equal(assertAttachableFile({ name: "clip.mp4", size: 80_000, type: "video/mp4" }), "video/mp4");
  });

  it("rejects executables and oversized files", () => {
    assert.throws(() => assertAttachableFile({ name: "setup.exe", size: 10, type: "application/octet-stream" }));
    assert.throws(() => assertAttachableFile({ name: "huge.png", size: 40 * 1024 * 1024, type: "image/png" }));
  });

  it("forces a download name for HTML and not for photos", () => {
    assert.equal(downloadFileName("poster.html", "text/html"), "poster.html");
    assert.equal(downloadFileName("photo.png", "image/png"), undefined);
  });

  it("drops non-http attachment URLs", () => {
    assert.equal(safeHttpUrl("https://example.supabase.co/storage/v1/object/sign/a"), "https://example.supabase.co/storage/v1/object/sign/a");
    assert.equal(safeHttpUrl("javascript:alert(1)"), null);
    assert.equal(safeHttpUrl("https://user:pass@example.com/a"), null);
  });

  it("sanitizes upload names and recognizes PNG magic", () => {
    assert.equal(sanitizeFilename("..\\evil/poster (1).png"), "poster (1).png");
    assert.equal(looksLikeImageBytes(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0, 0, 0, 0, 0]), "image/png"), true);
    assert.equal(looksLikeImageBytes(new Uint8Array(12), "image/png"), false);
  });
});
