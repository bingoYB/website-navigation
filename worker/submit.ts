// Public "recommend a site" endpoint, /api/submit.
// Verifies Turnstile, rate-limits per IP, then files a GitHub issue so the
// maintainer gets GitHub's email notification.
//
// Stored by scripts/setup-secrets.mjs:
//   GITHUB_TOKEN          secret, fine-grained PAT with Issues: read & write on the repo
//   TURNSTILE_SECRET_KEY  secret
//   TURNSTILE_SITE_KEY    public widget key returned to the browser
// Variables in wrangler.jsonc:
//   GITHUB_REPO           optional, defaults to bingoYB/website-navigation
//   SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY  public, used to spot already-listed sites
// Local testing only, in .dev.vars:
//   GITHUB_API            points at a mock of the GitHub API
import {
  issueBody,
  issueTitle,
  parseSubmission,
  urlKey,
} from "../utils/submission";

export type SubmitEnv = {
  GITHUB_TOKEN?: string;
  GITHUB_REPO?: string;
  GITHUB_API?: string;
  TURNSTILE_SECRET_KEY?: string;
  TURNSTILE_SITE_KEY?: string;
  SUPABASE_URL?: string;
  SUPABASE_PUBLISHABLE_KEY?: string;
};

const label = "site-submission";
const perHour = 5;
// Other origins that may call this endpoint. The site's own origin always may,
// whichever domain or preview address it is served from.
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

function json(request: Request, status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...cors(request),
    },
  });
}

function github(env: SubmitEnv, path: string, init: RequestInit = {}) {
  return fetch((env.GITHUB_API || "https://api.github.com") + path, {
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: "Bearer " + env.GITHUB_TOKEN,
      "User-Agent": "website-navigation-submit",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
    },
  });
}

async function verifyTurnstile(env: SubmitEnv, token: string, ip: string) {
  const form = new FormData();
  form.append("secret", env.TURNSTILE_SECRET_KEY);
  form.append("response", token);
  if (ip) form.append("remoteip", ip);
  const response = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    { method: "POST", body: form },
  );
  const result = (await response.json()) as { success: boolean };
  return result.success === true;
}

// Best effort: the Cache API is per data center, which is enough to stop bursts.
async function overLimit(ip: string) {
  const cache = (caches as unknown as { default: Cache }).default;
  const key = new Request("https://rate-limit.invalid/submit/" + encodeURIComponent(ip));
  const hit = await cache.match(key);
  const count = hit ? Number(await hit.text()) || 0 : 0;
  if (count >= perHour) return true;
  await cache.put(
    key,
    new Response(String(count + 1), { headers: { "Cache-Control": "max-age=3600" } }),
  );
  return false;
}

async function alreadyListed(env: SubmitEnv, url: string): Promise<boolean> {
  if (!env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY) return false;
  const host = new URL(url).hostname.replace(/^www\./, "");
  const response = await fetch(
    env.SUPABASE_URL +
      "/rest/v1/sites?select=url&url=ilike." +
      encodeURIComponent("*" + host + "*"),
    { headers: { apikey: env.SUPABASE_PUBLISHABLE_KEY } },
  ).catch(() => null);
  if (!response?.ok) return false;
  const rows = (await response.json()) as { url: string }[];
  return rows.some((row) => urlKey(row.url) === urlKey(url));
}

async function existingIssue(env: SubmitEnv, repo: string, url: string) {
  const host = new URL(url).hostname.replace(/^www\./, "");
  const query = `repo:${repo} is:issue is:open "${host}"`;
  const response = await github(env, "/search/issues?per_page=20&q=" + encodeURIComponent(query));
  if (!response.ok) return null;
  const { items = [] } = (await response.json()) as {
    items?: { html_url: string; body?: string }[];
  };
  const key = urlKey(url);
  return (
    items.find((issue) =>
      (issue.body || "").match(/https?:\/\/[^\s<>)\]]+/g)?.some((u) => urlKey(u) === key),
    )?.html_url ?? null
  );
}

export async function handleSubmit(request: Request, env: SubmitEnv): Promise<Response> {
  if (request.method === "OPTIONS")
    return new Response(null, { status: 204, headers: cors(request) });
  if (request.method === "GET" || request.method === "HEAD")
    return json(request, 200, {
      enabled: !!(env.GITHUB_TOKEN && env.TURNSTILE_SECRET_KEY && env.TURNSTILE_SITE_KEY),
      siteKey: env.TURNSTILE_SITE_KEY || null,
    });
  if (request.method === "POST") return submit(request, env);
  return new Response(null, { status: 405, headers: { Allow: "GET, HEAD, POST, OPTIONS" } });
}

async function submit(request: Request, env: SubmitEnv) {
  if (!env.GITHUB_TOKEN || !env.TURNSTILE_SECRET_KEY)
    return json(request, 503, { error: "在线提交暂未开放，请到 GitHub 提交 Issue" });
  const origin = request.headers.get("Origin");
  if (origin && !Object.keys(cors(request)).length)
    return json(request, 403, { error: "来源不被允许" });
  if (Number(request.headers.get("Content-Length") || 0) > 8192)
    return json(request, 413, { error: "内容过长" });

  let input: Record<string, unknown>;
  try {
    input = await request.json();
  } catch {
    return json(request, 400, { error: "请求格式不正确" });
  }
  // Honeypot: real users never see this field.
  if (input.website) return json(request, 200, { ok: true });

  const ip = request.headers.get("CF-Connecting-IP") || "";
  const token = typeof input.token === "string" ? input.token : "";
  if (!token || !(await verifyTurnstile(env, token, ip)))
    return json(request, 400, { error: "人机验证未通过，请刷新验证后重试" });

  const parsed = parseSubmission(input);
  if (parsed.ok === false) return json(request, 400, { error: parsed.error });
  const submission = parsed.value;

  if (await alreadyListed(env, submission.url))
    return json(request, 409, { error: "这个网站已经收录啦" });

  const repo = env.GITHUB_REPO || "bingoYB/website-navigation";
  const duplicate = await existingIssue(env, repo, submission.url);
  if (duplicate)
    return json(request, 409, { error: "已有人推荐过这个网站，正在审核中", issue: duplicate });

  if (ip && (await overLimit(ip)))
    return json(request, 429, { error: "提交太频繁，请一小时后再试" });

  const response = await github(env, `/repos/${repo}/issues`, {
    method: "POST",
    body: JSON.stringify({
      title: issueTitle(submission),
      body: issueBody(submission),
      labels: [label],
    }),
  });
  if (!response.ok) {
    console.error("GitHub issue creation failed", response.status, await response.text());
    return json(request, 502, { error: "提交失败，请稍后重试或直接到 GitHub 提交" });
  }
  const issue = (await response.json()) as { html_url: string; number: number };
  return json(request, 201, { ok: true, issue: issue.html_url, number: issue.number });
}
