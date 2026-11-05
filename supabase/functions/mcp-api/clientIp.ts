/** Prefer the platform client IP. A caller can prepend fake X-Forwarded-For hops. */

const IPV4 = /^(?:\d{1,3}\.){3}\d{1,3}$/;
const IPV6 = /^[0-9a-f:]+$/i;

function isIp(value: string) {
  return IPV4.test(value) || (value.includes(":") && IPV6.test(value));
}

function isPublicIp(value: string) {
  if (!isIp(value)) return false;
  const ip = value.toLowerCase();
  if (ip.includes(":")) {
    if (ip === "::1" || ip === "::") return false;
    if (ip.startsWith("fc") || ip.startsWith("fd") || ip.startsWith("fe80")) return false;
    return true;
  }
  const [a, b] = ip.split(".").map((part) => Number(part));
  if ([a, b].some((n) => Number.isNaN(n) || n > 255)) return false;
  if (a === 10 || a === 127 || a === 0) return false;
  if (a === 169 && b === 254) return false;
  if (a === 172 && b >= 16 && b <= 31) return false;
  if (a === 192 && b === 168) return false;
  if (a === 100 && b >= 64 && b <= 127) return false;
  return true;
}

export function clientIpFromHeaders(headers: Headers): string {
  const real = headers.get("x-real-ip")?.trim() ?? "";
  if (isPublicIp(real)) return real;
  const cf = headers.get("cf-connecting-ip")?.trim() ?? "";
  if (isPublicIp(cf)) return cf;
  const hops = (headers.get("x-forwarded-for") ?? "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  for (let i = hops.length - 1; i >= 0; i -= 1) {
    if (isPublicIp(hops[i])) return hops[i];
  }
  return hops[hops.length - 1] || "unknown";
}
