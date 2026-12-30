/** Upload rules shared by the mcp-api edge function and the Node test suite (no Deno imports). */

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
export const MAX_FILES_PER_SESSION = 200;
export const UPLOAD_TTL_SECONDS = 600;
export const INLINE_BASE64_HINT_BYTES = 48 * 1024;

const MIME_BY_EXT: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  heic: "image/heic",
  heif: "image/heif",
  pdf: "application/pdf",
  txt: "text/plain",
  md: "text/markdown",
  json: "application/json",
  csv: "text/csv",
  html: "text/html",
  htm: "text/html",
  zip: "application/zip",
  xml: "application/xml",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  epub: "application/epub+zip",
  mp4: "video/mp4",
  mov: "video/quicktime",
  mkv: "video/x-matroska",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  m4a: "audio/mp4",
  aac: "audio/aac",
  ogg: "audio/ogg",
  opus: "audio/opus",
  webm: "audio/webm",
  flac: "audio/flac",
  amr: "audio/amr",
  "3gp": "audio/3gpp",
  bin: "application/octet-stream",
  dat: "application/octet-stream",
};

export const AUDIO_MIMES = new Set([
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/wave",
  "audio/x-wav",
  "audio/mp4",
  "audio/m4a",
  "audio/x-m4a",
  "audio/aac",
  "audio/ogg",
  "audio/opus",
  "audio/webm",
  "audio/flac",
  "audio/amr",
  "audio/3gpp",
]);

/** Must stay in sync with storage.buckets.allowed_mime_types for session-files. */
export const UPLOAD_MIMES = new Set([...Object.values(MIME_BY_EXT)]);

const BLOCKED_EXT = new Set([
  "exe", "bat", "cmd", "com", "msi", "dll", "scr", "js", "mjs", "cjs", "vbs", "ps1", "sh", "apk", "ipa", "svg",
]);

export type UploadErrorCode =
  | "invalid_name"
  | "type_not_allowed"
  | "empty_file"
  | "file_too_large"
  | "too_many_files"
  | "invalid_sha256"
  | "upload_expired"
  | "not_uploaded"
  | "size_mismatch"
  | "hash_mismatch"
  | "content_mismatch";

export class UploadError extends Error {
  constructor(
    readonly code: UploadErrorCode,
    message: string,
  ) {
    super(message);
  }
}

export function fileExtension(name: string): string {
  const base = name.split(/[/\\]/).pop() ?? name;
  const dot = base.lastIndexOf(".");
  return dot >= 0 ? base.slice(dot + 1).toLowerCase() : "";
}

export function sanitizeFilename(name: string): string {
  const base = (name.split(/[/\\]/).pop() ?? "file").replace(/[^\w.\-()+ ]+/g, "_").trim();
  return (base.slice(0, 180) || "file").replace(/^\.+/, "") || "file";
}

/** Images and PDFs may render inline. HTML and other types must download so the browser does not execute them. */
export function downloadFileName(name: string, mime: string): string | undefined {
  const type = mime.toLowerCase().split(";")[0]!.trim();
  if (type.startsWith("image/") || type === "application/pdf") return undefined;
  return sanitizeFilename(name);
}

/** Signed storage redirects must stay on the project host or Supabase storage. */
export function isTrustedStorageUrl(target: string, supabaseUrl: string): boolean {
  try {
    const url = new URL(target);
    const api = new URL(supabaseUrl);
    if (url.username || url.password) return false;
    const localApi = api.hostname === "localhost" || api.hostname === "127.0.0.1";
    if (url.protocol === "http:") {
      if (!localApi || url.hostname !== api.hostname) return false;
    } else if (url.protocol !== "https:") {
      return false;
    }
    const host = url.hostname.toLowerCase();
    const apiHost = api.hostname.toLowerCase();
    return host === apiHost || host.endsWith(".supabase.co") || host.endsWith(".supabase.in");
  } catch {
    return false;
  }
}

/** Storage object names end up in signed URLs, so keep them free of spaces and brackets. */
export function storageObjectName(name: string): string {
  return sanitizeFilename(name).replace(/[^\w.\-]+/g, "_");
}

export function resolveUploadMime(name: string, mime?: unknown): string {
  const raw = typeof mime === "string" ? mime.toLowerCase().split(";")[0]!.trim() : "";
  const alias: Record<string, string> = {
    "image/jpg": "image/jpeg",
    "audio/mp3": "audio/mpeg",
    "audio/wave": "audio/wav",
    "audio/x-wav": "audio/wav",
    "audio/m4a": "audio/mp4",
    "audio/x-m4a": "audio/mp4",
  };
  const normalized = alias[raw] ?? raw;
  if (normalized && normalized !== "application/octet-stream") {
    if (!UPLOAD_MIMES.has(normalized)) {
      throw new UploadError("type_not_allowed", `MIME type ${normalized} is not allowed`);
    }
    return normalized;
  }
  return MIME_BY_EXT[fileExtension(name)] ?? "application/octet-stream";
}

export type UploadRequest = { name: string; mime: string; size: number };

export function validateUploadRequest(input: { name?: unknown; mime?: unknown; size?: unknown }): UploadRequest {
  const rawName = typeof input.name === "string" ? input.name.trim() : "";
  if (!rawName || rawName.length > 240) {
    throw new UploadError("invalid_name", "name is required (1-240 characters, include the extension)");
  }
  const name = sanitizeFilename(rawName);
  if (BLOCKED_EXT.has(fileExtension(name))) {
    throw new UploadError("type_not_allowed", `.${fileExtension(name)} files are not allowed`);
  }
  const size = typeof input.size === "number" ? input.size : Number.NaN;
  if (!Number.isInteger(size) || size < 1) {
    throw new UploadError("empty_file", "size must be the file's exact byte count (a positive integer)");
  }
  if (size > MAX_UPLOAD_BYTES) {
    throw new UploadError("file_too_large", `File is ${size} bytes; the limit is ${MAX_UPLOAD_BYTES} bytes (25 MB)`);
  }
  return { name, mime: resolveUploadMime(name, input.mime), size };
}

export function normalizeSha256(value: unknown): string {
  const hex = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (!/^[0-9a-f]{64}$/.test(hex)) {
    throw new UploadError("invalid_sha256", "sha256 must be the 64-character hex digest of the file");
  }
  return hex;
}

export function isUploadExpired(expiresAt: string | Date, now: Date = new Date()): boolean {
  return new Date(expiresAt).getTime() <= now.getTime();
}

export function checkUploadedFile(input: {
  declaredSize: number;
  expectedSha256: string;
  actualSize: number;
  actualSha256: string;
}) {
  if (input.actualSize !== input.declaredSize) {
    throw new UploadError(
      "size_mismatch",
      `Size mismatch: declared ${input.declaredSize} bytes but ${input.actualSize} bytes were uploaded. Re-upload the right file to the same URL, then complete again.`,
    );
  }
  if (input.actualSha256 !== input.expectedSha256) {
    throw new UploadError(
      "hash_mismatch",
      `Hash mismatch: uploaded file has sha256 ${input.actualSha256}, expected ${input.expectedSha256}. Re-upload the right file to the same URL, then complete again.`,
    );
  }
}

const startsWith = (bytes: Uint8Array, sig: number[], offset = 0) =>
  bytes.length >= offset + sig.length && sig.every((b, i) => bytes[offset + i] === b);

/** Rejects bytes that clearly are not what the declared type says (e.g. HTML labelled image/png). */
export function bytesMatchMime(bytes: Uint8Array, mime: string): boolean {
  switch (mime) {
    case "image/png":
      return startsWith(bytes, [0x89, 0x50, 0x4e, 0x47]);
    case "image/jpeg":
      return startsWith(bytes, [0xff, 0xd8, 0xff]);
    case "image/gif":
      return startsWith(bytes, [0x47, 0x49, 0x46, 0x38]);
    case "image/webp":
      return startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8);
    case "application/pdf":
      return startsWith(bytes, [0x25, 0x50, 0x44, 0x46]);
    case "application/zip":
    case "application/epub+zip":
    case "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    case "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":
    case "application/vnd.openxmlformats-officedocument.presentationml.presentation":
      return startsWith(bytes, [0x50, 0x4b]);
    case "application/msword":
    case "application/vnd.ms-excel":
    case "application/vnd.ms-powerpoint":
      return startsWith(bytes, [0xd0, 0xcf, 0x11, 0xe0]);
    case "video/mp4":
    case "video/quicktime":
      return startsWith(bytes, [0x66, 0x74, 0x79, 0x70], 4);
    case "video/webm":
    case "video/x-matroska":
      return startsWith(bytes, [0x1a, 0x45, 0xdf, 0xa3]);
    case "audio/mpeg":
    case "audio/mp3":
      return startsWith(bytes, [0x49, 0x44, 0x33]) || (bytes.length > 1 && bytes[0] === 0xff && (bytes[1]! & 0xe0) === 0xe0);
    case "audio/wav":
    case "audio/wave":
    case "audio/x-wav":
      return startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x41, 0x56, 0x45], 8);
    case "audio/ogg":
    case "audio/opus":
      return startsWith(bytes, [0x4f, 0x67, 0x67, 0x53]);
    case "audio/flac":
      return startsWith(bytes, [0x66, 0x4c, 0x61, 0x43]);
    case "audio/amr":
      return startsWith(bytes, [0x23, 0x21, 0x41, 0x4d, 0x52]);
    case "audio/webm":
      return startsWith(bytes, [0x1a, 0x45, 0xdf, 0xa3]);
    case "audio/mp4":
    case "audio/m4a":
    case "audio/x-m4a":
    case "audio/aac":
    case "audio/3gpp":
      return startsWith(bytes, [0x66, 0x74, 0x79, 0x70], 4) || (bytes.length > 1 && bytes[0] === 0xff && (bytes[1] === 0xf1 || bytes[1] === 0xf9));
    case "text/plain":
    case "text/markdown":
    case "text/csv":
    case "text/html":
    case "application/json":
    case "application/xml":
    case "text/xml":
      return !bytes.subarray(0, 8192).includes(0);
    default:
      return true;
  }
}

export function checkUploadedContent(bytes: Uint8Array, mime: string) {
  if (!bytesMatchMime(bytes, mime)) {
    throw new UploadError("content_mismatch", `Uploaded bytes do not look like ${mime}. Check the file and the mime you declared.`);
  }
}

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export const DEFAULT_UPLOAD_ORIGINS = [
  "https://ainiconva.com",
  "https://ainiconva.powchcharles.workers.dev",
] as const;

const UPLOAD_TOKEN_RE = /^upl_[0-9a-f]{64}$/;

export function newUploadToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return `upl_${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")}`;
}

export function isUploadToken(value: unknown): value is string {
  return typeof value === "string" && UPLOAD_TOKEN_RE.test(value);
}

export async function hashUploadToken(token: string): Promise<string> {
  return sha256Hex(new TextEncoder().encode(token));
}

export async function uploadTokensMatch(token: string, expectedHash: string): Promise<boolean> {
  if (!isUploadToken(token) || !/^[0-9a-f]{64}$/.test(expectedHash)) return false;
  const actual = await hashUploadToken(token);
  if (actual.length !== expectedHash.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i++) diff |= actual.charCodeAt(i) ^ expectedHash.charCodeAt(i);
  return diff === 0;
}

export function publicUploadUrl(origin: string, uploadId: string, token: string): string {
  return `${origin.replace(/\/$/, "")}/upload/${uploadId}?t=${encodeURIComponent(token)}`;
}

export function uploadUrlHostIsAllowed(url: string): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return host === "ainiconva.com" || host === "www.ainiconva.com" || host.endsWith(".workers.dev");
  } catch {
    return false;
  }
}

export function parseUploadPath(pathname: string): string | null {
  const match = pathname.match(/^\/upload\/([0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})\/?$/i);
  return match?.[1] ?? null;
}

export function uploadInstructions(uploadUrl: string, mime: string, name: string) {
  const quoted = `"${uploadUrl}"`;
  return {
    curl: `curl -sS -f -X PUT -T "${name}" -H "Content-Type: ${mime}" ${quoted}`,
    windows_powershell: `curl.exe -sS -f -X PUT -T "${name}" -H "Content-Type: ${mime}" ${quoted}`,
    sha256: `sha256sum "${name}"  (macOS: shasum -a 256 "${name}"; PowerShell: (Get-FileHash "${name}" -Algorithm SHA256).Hash)`,
  };
}
