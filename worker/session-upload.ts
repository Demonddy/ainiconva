import { parseUploadPath } from "../supabase/functions/mcp-api/uploads.ts";

const UPLOAD_ORIGINS = new Set([
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "https://ainiconva.com",
  "https://www.ainiconva.com",
  "https://ainiconva.powchcharles.workers.dev",
]);

export function uploadCors(request: Request): Record<string, string> {
  const origin = request.headers.get("Origin") ?? "";
  const allow = UPLOAD_ORIGINS.has(origin) ? origin : "";
  return {
    ...(allow ? { "Access-Control-Allow-Origin": allow, Vary: "Origin" } : {}),
    "Access-Control-Allow-Methods": "PUT, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-Upload-Token",
    "Cache-Control": "no-store",
  };
}

function json(request: Request, status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...uploadCors(request), "Content-Type": "application/json" },
  });
}

export function isSessionUploadPath(pathname: string) {
  return parseUploadPath(pathname) !== null;
}

/** Agent sandboxes often block supabase.co. Accept the file here and forward it to Storage. */
export async function handleSessionUpload(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: uploadCors(request) });
  if (request.method !== "PUT") {
    return json(request, 405, { error: "PUT the file with curl -T. Do not open this URL in a browser." });
  }

  const uploadId = parseUploadPath(url.pathname);
  const token = url.searchParams.get("t")?.trim() || request.headers.get("X-Upload-Token")?.trim() || "";
  if (!uploadId || !token) return json(request, 400, { error: "upload id and token required" });

  const apiUrl = (env.VITE_MCP_API_URL || "").replace(/\/$/, "");
  if (!apiUrl) return json(request, 500, { error: "Upload proxy is not configured" });

  const resolved = await fetch(apiUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "resolve_session_upload", upload_id: uploadId, token }),
  });
  const info = (await resolved.json().catch(() => ({}))) as {
    error?: string;
    code?: string;
    storage_upload_url?: string;
    mime?: string;
    size?: number;
  };
  if (!resolved.ok || !info.storage_upload_url) {
    return json(request, resolved.status === 200 ? 400 : resolved.status, {
      error: info.error || "Upload is not available",
      code: info.code,
    });
  }

  const declared = typeof info.size === "number" ? info.size : 0;
  const announced = Number(request.headers.get("Content-Length") ?? "");
  if (Number.isFinite(announced) && announced > 0 && declared > 0 && announced !== declared) {
    return json(request, 400, {
      error: `Size mismatch: Content-Length is ${announced} but this upload was reserved for ${declared} bytes`,
      code: "size_mismatch",
    });
  }

  const forwarded = await fetch(info.storage_upload_url, {
    method: "PUT",
    headers: {
      "Content-Type": info.mime || request.headers.get("Content-Type") || "application/octet-stream",
      "x-upsert": "true",
    },
    body: request.body,
  });
  if (!forwarded.ok) {
    return json(request, 502, { error: "Storage rejected the upload", code: "storage_rejected" });
  }
  return json(request, 200, { ok: true, upload_id: uploadId, next: "Call complete_session_upload with this upload_id and the file's sha256." });
}
