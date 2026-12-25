// Shared by the endpoints under /api: who may call them and how they answer.

// Other origins that may call them. The site's own origin always may, whichever
// domain or preview address it is served from.
const allowedOrigins = [
  /^https:\/\/nav\.imbingo\.top$/,
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/,
];

function cors(request: Request): Record<string, string> {
  const origin = request.headers.get("Origin") || "";
  if (
    origin !== new URL(request.url).origin &&
    !allowedOrigins.some((pattern) => pattern.test(origin))
  )
    return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

/** The page that calls belongs to another site. */
export function foreign(request: Request) {
  return !!request.headers.get("Origin") && !Object.keys(cors(request)).length;
}

export function json(request: Request, status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...cors(request),
    },
  });
}

export function preflight(request: Request) {
  return new Response(null, { status: 204, headers: cors(request) });
}

export function wrongMethod() {
  return new Response(null, {
    status: 405,
    headers: { Allow: "GET, HEAD, POST, OPTIONS" },
  });
}

/** The cache of the data center; the DOM types only know named caches. */
export function edgeCache() {
  return (caches as unknown as { default: Cache }).default;
}

/** Rate limiting binding, see "ratelimits" in wrangler.jsonc. */
export type RateLimit = {
  limit: (options: { key: string }) => Promise<{ success: boolean }>;
};

/**
 * Whom a rate limit counts: the address, or for IPv6 the /64 network, because
 * one connection can use any address in it.
 */
export function visitorKey(request: Request) {
  const ip = request.headers.get("CF-Connecting-IP") || "";
  if (!ip.includes(":")) return ip;
  const [head, tail] = ip.split("::");
  const start = head ? head.split(":") : [];
  const end = tail ? tail.split(":") : [];
  const zeros = Array(Math.max(0, 8 - start.length - end.length)).fill("0");
  return [...start, ...zeros, ...end].slice(0, 4).join(":");
}
