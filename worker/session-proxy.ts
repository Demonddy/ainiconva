const SESSION_PATH = /^\/(session|file)\/([0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})\/?$/i;

export function isPublicSessionPath(pathname: string) {
  return SESSION_PATH.test(pathname);
}

export function hasSessionCapability(url: URL) {
  return Boolean(url.searchParams.get("w")?.trim() || url.searchParams.get("s")?.trim());
}

function proxyCors(): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "content-type, accept",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Cache-Control": "no-store",
  };
}

export async function handlePublicSession(request: Request, env: Env): Promise<Response> {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: proxyCors() });
  }
  if (request.method !== "GET" && request.method !== "POST") {
    return Response.json({ error: "GET or POST only" }, { status: 405, headers: proxyCors() });
  }

  const url = new URL(request.url);
  const apiBase = (env.VITE_MCP_API_URL || "").replace(/\/$/, "");
  if (!apiBase) {
    return Response.json({ error: "Session proxy is not configured" }, { status: 500, headers: proxyCors() });
  }

  const target = `${apiBase}${url.pathname}${url.search}`;
  const headers = new Headers();
  const accept = request.headers.get("Accept");
  const contentType = request.headers.get("Content-Type");
  const fetchDest = request.headers.get("Sec-Fetch-Dest");
  const fetchMode = request.headers.get("Sec-Fetch-Mode");
  const documentGet =
    request.method === "GET" &&
    ((fetchDest ?? "").toLowerCase() === "document" || (fetchMode ?? "").toLowerCase() === "navigate");
  if (documentGet) headers.set("Accept", "text/html");
  else if (accept) headers.set("Accept", accept);
  if (contentType) headers.set("Content-Type", contentType);
  if (fetchDest) headers.set("Sec-Fetch-Dest", fetchDest);

  const upstream = await fetch(target, {
    method: request.method,
    headers,
    body: request.method === "POST" ? await request.arrayBuffer() : undefined,
  });

  const out = new Headers(proxyCors());
  const upstreamType = upstream.headers.get("Content-Type");
  const upstreamCsp = upstream.headers.get("Content-Security-Policy");
  const bytes = await upstream.arrayBuffer();
  const start = new TextDecoder().decode(bytes.slice(0, 64)).trimStart().toLowerCase();
  const looksHtml = start.startsWith("<!doctype html") || start.startsWith("<html");
  if (looksHtml) {
    out.set("Content-Type", "text/html; charset=utf-8");
    out.set(
      "Content-Security-Policy",
      "default-src 'none'; style-src 'unsafe-inline'; img-src data: https:; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
    );
  } else {
    if (upstreamType) out.set("Content-Type", upstreamType);
    if (upstreamCsp) out.set("Content-Security-Policy", upstreamCsp);
  }
  return new Response(bytes, { status: upstream.status, headers: out });
}

export function chatGptOpenApi(origin: string) {
  const base = origin.replace(/\/$/, "");
  return {
    openapi: "3.1.0",
    info: {
      title: "Ainiconva session update",
      version: "1.0.0",
      description: "Read and update one Ainiconva library session with its update link secret.",
    },
    servers: [{ url: base }],
    paths: {
      "/session/{id}": {
        get: {
          operationId: "getSession",
          summary: "Read one session",
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string" } },
            { name: "w", in: "query", required: true, schema: { type: "string" } },
          ],
          responses: { "200": { description: "Session transcript" }, "202": { description: "Approval required" } },
        },
        post: {
          operationId: "updateSession",
          summary: "Append or replace turns in one session",
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string" } },
            { name: "w", in: "query", required: true, schema: { type: "string" } },
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    mode: { type: "string", enum: ["append", "replace"] },
                    messages: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          role: { type: "string", enum: ["user", "assistant"] },
                          content: { type: "string" },
                        },
                        required: ["role", "content"],
                      },
                    },
                  },
                  required: ["mode", "messages"],
                },
              },
            },
          },
          responses: { "200": { description: "Updated" }, "202": { description: "Approval required" } },
        },
      },
    },
  };
}
