import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, it } from "node:test";
import {
  bytesMatchMime,
  downloadFileName,
  isTrustedStorageUrl,
  checkUploadedContent,
  checkUploadedFile,
  hashUploadToken,
  isUploadExpired,
  isUploadToken,
  MAX_UPLOAD_BYTES,
  newUploadToken,
  normalizeSha256,
  parseUploadPath,
  publicUploadUrl,
  resolveUploadMime,
  sha256Hex,
  storageObjectName,
  UploadError,
  uploadInstructions,
  uploadTokensMatch,
  uploadUrlHostIsAllowed,
  validateUploadRequest,
} from "../supabase/functions/mcp-api/uploads.ts";

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);

function code(fn: () => unknown) {
  try {
    fn();
  } catch (err) {
    assert.ok(err instanceof UploadError, `expected UploadError, got ${String(err)}`);
    return err.code;
  }
  assert.fail("expected an UploadError");
}

describe("validateUploadRequest", () => {
  it("accepts PNG and HTML posters and infers mime from the extension", () => {
    assert.deepEqual(validateUploadRequest({ name: "poster-01.png", size: 312_000 }), {
      name: "poster-01.png",
      mime: "image/png",
      size: 312_000,
    });
    assert.equal(validateUploadRequest({ name: "poster.html", size: 336_000 }).mime, "text/html");
    assert.equal(validateUploadRequest({ name: "photo.jpg", mime: "image/jpg", size: 10 }).mime, "image/jpeg");
    assert.equal(
      validateUploadRequest({ name: "brief.docx", size: 8_000 }).mime,
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    );
    assert.equal(validateUploadRequest({ name: "clip.mp4", size: 80_000 }).mime, "video/mp4");
  });

  it("rejects bad names, blocked types, empty and oversized files", () => {
    assert.equal(code(() => validateUploadRequest({ name: "", size: 10 })), "invalid_name");
    assert.equal(code(() => validateUploadRequest({ name: "setup.exe", size: 10 })), "type_not_allowed");
    assert.equal(code(() => validateUploadRequest({ name: "x.svg", size: 10 })), "type_not_allowed");
    assert.equal(code(() => validateUploadRequest({ name: "a.png", mime: "application/x-msdownload", size: 10 })), "type_not_allowed");
    assert.equal(code(() => validateUploadRequest({ name: "a.png", size: 0 })), "empty_file");
    assert.equal(code(() => validateUploadRequest({ name: "a.png", size: 1.5 })), "empty_file");
    assert.equal(code(() => validateUploadRequest({ name: "a.png", size: MAX_UPLOAD_BYTES + 1 })), "file_too_large");
  });

  it("strips path segments and keeps storage names URL-safe", () => {
    assert.equal(validateUploadRequest({ name: "../../etc/poster (1).png", size: 5 }).name, "poster (1).png");
    assert.equal(storageObjectName("poster (1).png"), "poster_1_.png");
  });

  it("falls back to octet-stream for unknown extensions", () => {
    assert.equal(resolveUploadMime("blob.xyz"), "application/octet-stream");
  });
});

describe("upload completion checks", () => {
  it("normalizes sha256 and rejects malformed digests", () => {
    assert.equal(normalizeSha256("AB".repeat(32)), "ab".repeat(32));
    assert.equal(code(() => normalizeSha256("abc")), "invalid_sha256");
  });

  it("reports size and hash mismatches distinctly", () => {
    const sha = "a".repeat(64);
    assert.equal(
      code(() => checkUploadedFile({ declaredSize: 10, expectedSha256: sha, actualSize: 9, actualSha256: sha })),
      "size_mismatch",
    );
    assert.equal(
      code(() => checkUploadedFile({ declaredSize: 10, expectedSha256: sha, actualSize: 10, actualSha256: "b".repeat(64) })),
      "hash_mismatch",
    );
    assert.doesNotThrow(() => checkUploadedFile({ declaredSize: 10, expectedSha256: sha, actualSize: 10, actualSha256: sha }));
  });

  it("treats the 10-minute window as expired at the boundary", () => {
    const now = new Date("2026-10-31T12:00:00Z");
    assert.equal(isUploadExpired("2026-10-31T12:00:00Z", now), true);
    assert.equal(isUploadExpired("2026-10-31T12:09:59Z", now), false);
  });

  it("matches sha256Hex with Node's hash", async () => {
    const bytes = new TextEncoder().encode("<html>poster</html>");
    assert.equal(await sha256Hex(bytes), createHash("sha256").update(bytes).digest("hex"));
  });

  it("rejects bytes that do not match the declared type", () => {
    assert.equal(bytesMatchMime(PNG, "image/png"), true);
    assert.equal(bytesMatchMime(new TextEncoder().encode("<html>"), "image/png"), false);
    assert.equal(bytesMatchMime(new TextEncoder().encode("<html>"), "text/html"), true);
    assert.equal(bytesMatchMime(PNG, "text/html"), false);
    assert.equal(code(() => checkUploadedContent(new Uint8Array(12), "image/png")), "content_mismatch");
    const wav = Uint8Array.from([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x41, 0x56, 0x45]);
    assert.equal(bytesMatchMime(wav, "audio/wav"), true);
    assert.equal(bytesMatchMime(new TextEncoder().encode("<html>"), "audio/mpeg"), false);
  });
});

describe("uploadInstructions", () => {
  it("gives curl -T PUT commands aimed at ainiconva.com, not supabase.co", () => {
    const url = publicUploadUrl("https://ainiconva.com", "11111111-1111-4111-8111-111111111111", "upl_" + "ab".repeat(32));
    assert.equal(uploadUrlHostIsAllowed(url), true);
    assert.equal(uploadUrlHostIsAllowed("https://tbynfezctaigvtyqkkll.supabase.co/storage/v1/object/upload/sign/x"), false);
    assert.equal(parseUploadPath("/upload/11111111-1111-4111-8111-111111111111"), "11111111-1111-4111-8111-111111111111");
    const cmd = uploadInstructions(url, "image/png", "poster.png");
    assert.match(cmd.curl, /^curl .*-X PUT -T "poster\.png" -H "Content-Type: image\/png"/);
    assert.match(cmd.curl, /ainiconva\.com\/upload\//);
    assert.equal(cmd.curl.includes("supabase.co"), false);
    assert.match(cmd.windows_powershell, /^curl\.exe /);
  });

  it("downloads HTML and only redirects to the storage host", () => {
    assert.equal(downloadFileName("poster.html", "text/html"), "poster.html");
    assert.equal(downloadFileName("photo.png", "image/png"), undefined);
    assert.equal(downloadFileName("doc.pdf", "application/pdf"), undefined);
    const api = "https://example.supabase.co";
    assert.equal(isTrustedStorageUrl("https://example.supabase.co/storage/v1/object/sign/a", api), true);
    assert.equal(isTrustedStorageUrl("https://evil.example/steal", api), false);
    assert.equal(isTrustedStorageUrl("javascript:alert(1)", api), false);
    assert.equal(isTrustedStorageUrl("http://127.0.0.1:54321/storage/v1/object/sign/a", "http://127.0.0.1:54321"), true);
  });

  it("hashes upload tokens and rejects lookalikes", async () => {
    const token = newUploadToken();
    assert.equal(isUploadToken(token), true);
    const digest = await hashUploadToken(token);
    assert.equal(await uploadTokensMatch(token, digest), true);
    assert.equal(await uploadTokensMatch(newUploadToken(), digest), false);
  });
});
