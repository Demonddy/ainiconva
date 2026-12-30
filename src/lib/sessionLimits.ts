/** Shared caps for session text and attachments. Keep a hard limit to stop abuse. */
export const MAX_MESSAGE_CHARS = 2_000_000;
export const MAX_FILE_BYTES = 25 * 1024 * 1024;
export const MAX_FILES_PER_MESSAGE = 12;
export const MAX_FILES_PER_SESSION = 200;
export const SESSION_FILES_BUCKET = "session-files";

const IMAGE_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/gif",
  "image/heic",
  "image/heif",
]);

const DOC_MIMES = new Set([
  "application/pdf",
  "text/plain",
  "text/markdown",
  "application/json",
  "text/csv",
  "text/html",
  "application/xml",
  "text/xml",
  "application/zip",
  "application/epub+zip",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/msword",
  "application/vnd.ms-excel",
  "application/vnd.ms-powerpoint",
  "application/octet-stream",
]);

const BLOCKED_EXT = new Set([
  "exe",
  "bat",
  "cmd",
  "com",
  "msi",
  "dll",
  "scr",
  "js",
  "mjs",
  "cjs",
  "vbs",
  "ps1",
  "sh",
  "apk",
  "ipa",
]);

const ALLOWED_EXT = new Set([
  "png",
  "jpg",
  "jpeg",
  "webp",
  "gif",
  "heic",
  "heif",
  "pdf",
  "txt",
  "md",
  "json",
  "csv",
  "html",
  "htm",
  "zip",
  "xml",
  "docx",
  "xlsx",
  "pptx",
  "epub",
  "mp4",
  "mov",
  "mkv",
  "mp3",
  "wav",
  "m4a",
  "aac",
  "ogg",
  "opus",
  "webm",
  "flac",
  "amr",
  "3gp",
  "bin",
  "dat",
]);

const VIDEO_MIMES = new Set(["video/mp4", "video/quicktime", "video/webm", "video/x-matroska"]);

const AUDIO_MIMES = new Set([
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

export const SESSION_FILE_ACCEPT = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "image/heic",
  "image/heif",
  "audio/mpeg",
  "audio/wav",
  "audio/mp4",
  "audio/aac",
  "audio/ogg",
  "audio/webm",
  "audio/flac",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".gif",
  ".heic",
  ".heif",
  ".pdf",
  ".txt",
  ".md",
  ".json",
  ".csv",
  ".html",
  ".xml",
  ".zip",
  ".docx",
  ".xlsx",
  ".pptx",
  ".epub",
  ".mp4",
  ".mov",
  ".mkv",
  ".mp3",
  ".wav",
  ".m4a",
  ".aac",
  ".ogg",
  ".opus",
  ".webm",
  ".flac",
  ".amr",
  ".3gp",
  ".bin",
].join(",");

export type SessionFileRef = {
  id: string;
  name: string;
  mime: string;
  byte_size: number;
  storage_path?: string;
  message_seq?: number | null;
  url?: string;
};

export function fileExtension(name: string): string {
  const base = name.split(/[/\\]/).pop() ?? name;
  const dot = base.lastIndexOf(".");
  return dot >= 0 ? base.slice(dot + 1).toLowerCase() : "";
}

export function sanitizeFilename(name: string): string {
  const base = (name.split(/[/\\]/).pop() ?? "file").replace(/[^\w.\-()+ ]+/g, "_").trim();
  const clipped = base.slice(0, 180) || "file";
  return clipped.replace(/^\.+/, "") || "file";
}

export function isImageMime(mime: string): boolean {
  return IMAGE_MIMES.has(mime.toLowerCase().split(";")[0]!.trim());
}

export function isAudioMime(mime: string): boolean {
  return AUDIO_MIMES.has(mime.toLowerCase().split(";")[0]!.trim());
}

/** Images and PDFs may render inline. HTML and other types must download. */
export function downloadFileName(name: string, mime: string): string | undefined {
  const type = mime.toLowerCase().split(";")[0]!.trim();
  if (isImageMime(type) || isAudioMime(type) || type === "application/pdf") return undefined;
  return sanitizeFilename(name);
}

/** Attachment links may only be http(s) URLs. javascript: and other schemes are dropped. */
export function safeHttpUrl(value: string | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.username || url.password) return null;
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.href;
  } catch {
    return null;
  }
}

export function isBlockedFilename(name: string): boolean {
  return BLOCKED_EXT.has(fileExtension(name));
}

export function normalizeMime(file: { type?: string; name: string }): string {
  const raw = (file.type ?? "").toLowerCase().split(";")[0]!.trim();
  if (IMAGE_MIMES.has(raw) || DOC_MIMES.has(raw) || AUDIO_MIMES.has(raw) || VIDEO_MIMES.has(raw)) {
    if (raw === "image/jpg") return "image/jpeg";
    if (raw === "audio/mp3") return "audio/mpeg";
    return raw;
  }
  const ext = fileExtension(file.name);
  if (ext === "png") return "image/png";
  if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
  if (ext === "webp") return "image/webp";
  if (ext === "gif") return "image/gif";
  if (ext === "heic") return "image/heic";
  if (ext === "heif") return "image/heif";
  if (ext === "pdf") return "application/pdf";
  if (ext === "txt") return "text/plain";
  if (ext === "md") return "text/markdown";
  if (ext === "json") return "application/json";
  if (ext === "csv") return "text/csv";
  if (ext === "html" || ext === "htm") return "text/html";
  if (ext === "xml") return "application/xml";
  if (ext === "zip") return "application/zip";
  if (ext === "docx") return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  if (ext === "xlsx") return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  if (ext === "pptx") return "application/vnd.openxmlformats-officedocument.presentationml.presentation";
  if (ext === "epub") return "application/epub+zip";
  if (ext === "mp4") return "video/mp4";
  if (ext === "mov") return "video/quicktime";
  if (ext === "mkv") return "video/x-matroska";
  if (ext === "mp3") return "audio/mpeg";
  if (ext === "wav") return "audio/wav";
  if (ext === "m4a") return "audio/mp4";
  if (ext === "aac") return "audio/aac";
  if (ext === "ogg") return "audio/ogg";
  if (ext === "opus") return "audio/opus";
  if (ext === "webm") return "audio/webm";
  if (ext === "flac") return "audio/flac";
  if (ext === "amr") return "audio/amr";
  if (ext === "3gp") return "audio/3gpp";
  return "application/octet-stream";
}

export function assertAttachableFile(file: { name: string; size: number; type?: string }): string {
  if (file.size <= 0) throw new Error("empty");
  if (file.size > MAX_FILE_BYTES) throw new Error("too-large");
  if (isBlockedFilename(file.name)) throw new Error("blocked");
  const ext = fileExtension(file.name);
  const mime = normalizeMime(file);
  if (ext && !ALLOWED_EXT.has(ext) && mime === "application/octet-stream") {
    throw new Error("type");
  }
  if (!IMAGE_MIMES.has(mime) && !DOC_MIMES.has(mime) && !AUDIO_MIMES.has(mime) && !VIDEO_MIMES.has(mime)) throw new Error("type");
  return mime;
}

export function looksLikeImageBytes(bytes: Uint8Array, mime: string): boolean {
  if (!isImageMime(mime)) return true;
  if (bytes.length < 12) return false;
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return true;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return true;
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) return true;
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return true;
  }
  // HEIC/HEIF brands sit in the ftyp box; allow those containers through.
  if (mime === "image/heic" || mime === "image/heif") return true;
  return false;
}
