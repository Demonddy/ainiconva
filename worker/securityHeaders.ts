const BASE_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};

export function contentSecurityPolicy(supabaseUrl: string | undefined): string {
  const connect = ["'self'"];
  const img = ["'self'", "data:", "https://*.supabase.co"];
  const media = ["'self'", "blob:", "https://*.supabase.co"];
  try {
    if (supabaseUrl) {
      const origin = new URL(supabaseUrl).origin;
      const host = new URL(supabaseUrl).host;
      connect.push(origin, `wss://${host}`);
      img.push(origin);
      media.push(origin);
    }
  } catch {
    connect.push("https://*.supabase.co", "wss://*.supabase.co");
  }
  if (!connect.some((src) => src.includes("supabase.co"))) {
    connect.push("https://*.supabase.co", "wss://*.supabase.co");
  }
  return [
    "default-src 'self'",
    `connect-src ${connect.join(" ")}`,
    `img-src ${img.join(" ")}`,
    `media-src ${media.join(" ")}`,
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'none'",
    "object-src 'none'",
  ].join("; ");
}

export function applySecurityHeaders(response: Response, request: Request, supabaseUrl?: string): Response {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(BASE_HEADERS)) {
    if (!headers.has(key)) headers.set(key, value);
  }
  if (new URL(request.url).protocol === "https:" && !headers.has("Strict-Transport-Security")) {
    headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  const type = headers.get("content-type") ?? "";
  if (type.includes("text/html") && !headers.has("content-security-policy")) {
    headers.set("Content-Security-Policy", contentSecurityPolicy(supabaseUrl));
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
