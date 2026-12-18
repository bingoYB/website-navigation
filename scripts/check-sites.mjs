// Scheduled link check: probe every catalog URL and record the results in Supabase.
//
// Usage: node scripts/check-sites.mjs [--dry-run]
// Env:   SUPABASE_SECRET_KEY  required to record results (service role); without it the run is a dry run
//        SUPABASE_URL         defaults to the project in utils/config.ts
//        GITHUB_TOKEN, GITHUB_REPOSITORY  optional; open an issue when sites get disabled
//        GITHUB_STEP_SUMMARY  optional; a markdown report for the Actions run page
//
// Status per URL:
//   ok    2xx/3xx after redirects
//   warn  the site answered but refused us (401/403/429/503, bot walls), timed out,
//         or reset the connection:
//         shown in the admin page, never disables a site
//   down  DNS failure, refused connection, TLS certificate error, 404/410 or 5xx (not 503)
// A site that is "down" DOWN_AFTER runs in a row is disabled (reason "auto");
// the next "ok" restores it. Sites an admin disabled by hand are never restored.
import { appendFileSync, readFileSync } from "node:fs";

const DOWN_AFTER = 3;
const CONCURRENCY = 8;
const config = readFileSync(new URL("../utils/config.ts", import.meta.url), "utf8");
const fallback = (name) => config.match(new RegExp(name + `[^"]*"([^"]+)"`))?.[1];
const supabaseUrl = process.env.SUPABASE_URL || fallback("NEXT_PUBLIC_SUPABASE_URL");
const publishableKey = fallback("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
const secretKey = process.env.SUPABASE_SECRET_KEY;
const dryRun = process.argv.includes("--dry-run") || !secretKey;

const headers = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
};
// Clear signs a site is gone. Resets, dropped sockets and unreachable networks
// are left as "warn": runners sit outside China and some sites block them.
const downCodes = new Set([
  "ENOTFOUND",
  "ECONNREFUSED",
  "CERT_HAS_EXPIRED",
  "ERR_TLS_CERT_ALTNAME_INVALID",
  "DEPTH_ZERO_SELF_SIGNED_CERT",
  "SELF_SIGNED_CERT_IN_CHAIN",
  "ERR_SSL_WRONG_VERSION_NUMBER",
]);

export async function probe(url, timeout = 15000) {
  try {
    const response = await fetch(url, {
      headers,
      redirect: "follow",
      signal: AbortSignal.timeout(timeout),
    });
    await response.body?.cancel().catch(() => {});
    const code = response.status;
    let detail = "HTTP " + code;
    if (response.redirected) {
      const from = new URL(url).host;
      const to = new URL(response.url).host;
      if (from !== to) detail += " → " + to;
    }
    if (code < 400) return { status: "ok", detail };
    // 503 is also what many bot walls answer with.
    if (code === 404 || code === 410 || (code >= 500 && code !== 503))
      return { status: "down", detail };
    return { status: "warn", detail };
  } catch (error) {
    const cause = error.cause ?? {};
    const code = cause.code || error.name;
    const detail = String(
      cause.code ? code + (cause.reason ? " " + cause.reason : "") : cause.message || error.message,
    ).slice(0, 200);
    if (code === "TimeoutError" || code === "UND_ERR_CONNECT_TIMEOUT")
      return { status: "warn", detail: "超时 " + timeout / 1000 + "s" };
    // Browsers fetch missing intermediate certificates themselves; Node does not.
    if (code === "UNABLE_TO_GET_ISSUER_CERT_LOCALLY" || code === "UNABLE_TO_VERIFY_LEAF_SIGNATURE")
      return { status: "warn", detail: "证书链不完整 " + code };
    if (downCodes.has(code)) return { status: "down", detail };
    return { status: "warn", detail };
  }
}

async function pool(items, worker) {
  const queue = [...items];
  const run = async () => {
    while (queue.length) await worker(queue.shift());
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, run));
}

async function rest(path, init = {}) {
  const key = init.method === "POST" ? secretKey : secretKey || publishableKey;
  const response = await fetch(supabaseUrl + "/rest/v1/" + path, {
    ...init,
    headers: { apikey: key, "Content-Type": "application/json", ...init.headers },
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok)
    throw new Error(path + " → HTTP " + response.status + " " + (await response.text()));
  return response.json();
}

const md = (text) => String(text ?? "").replace(/[|\\`*_[\]<>]/g, "\\$&");

async function openIssue(changes) {
  const token = process.env.GITHUB_TOKEN;
  const repo = process.env.GITHUB_REPOSITORY;
  const disabled = changes.filter((row) => row.action === "disabled");
  if (!token || !repo || !disabled.length) return;
  const date = new Date().toISOString().slice(0, 10);
  const body = [
    `巡检发现 ${disabled.length} 个网站连续 ${DOWN_AFTER} 次无法访问，已自动标记为「暂时失效」。`,
    "",
    "| 网站 | 网址 | 最近结果 |",
    "| --- | --- | --- |",
    ...disabled.map((row) => `| ${md(row.name)} | <${row.url}> | ${md(row.detail)} |`),
    "",
    "网站恢复访问后，下次巡检会自动取消标记。确认不再需要的，可以在 [管理后台](https://nav.imbingo.top/admin?status=auto) 里批量删除。",
  ].join("\n");
  const response = await fetch(`https://api.github.com/repos/${repo}/issues`, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token,
      Accept: "application/vnd.github+json",
      "User-Agent": "website-navigation-site-check",
    },
    body: JSON.stringify({
      title: `失效网站巡检 ${date}：${disabled.length} 个网站已标记失效`,
      body,
      labels: ["link-check"],
    }),
  });
  if (!response.ok) console.warn("issue not created: HTTP " + response.status);
  else console.log("issue opened: " + (await response.json()).html_url);
}

function report(rows, changes, checked) {
  const counts = { ok: 0, warn: 0, down: 0 };
  for (const row of rows.values()) counts[row.status]++;
  const lines = [
    `## 网站巡检 ${dryRun ? "（试运行，未写入）" : ""}`,
    "",
    `检查 ${checked} 个网址：正常 ${counts.ok}，需复核 ${counts.warn}，无法访问 ${counts.down}。`,
    "",
  ];
  const actions = changes.filter((row) => row.action);
  if (actions.length) {
    lines.push("| 变化 | 网站 | 网址 | 结果 |", "| --- | --- | --- | --- |");
    for (const row of actions)
      lines.push(
        `| ${row.action === "disabled" ? "已标记失效" : "已恢复"} | ${md(row.name)} | <${row.url}> | ${md(row.detail)} |`,
      );
    lines.push("");
  }
  const failing = [...rows].filter(([, row]) => row.status !== "ok");
  if (failing.length) {
    lines.push("| 状态 | 网址 | 结果 |", "| --- | --- | --- |");
    for (const [url, row] of failing)
      lines.push(`| ${row.status === "down" ? "无法访问" : "需复核"} | <${url}> | ${md(row.detail)} |`);
  }
  const text = lines.join("\n") + "\n";
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, text);
  console.log(text);
}

async function main() {
  if (!secretKey)
    console.log("::warning::SUPABASE_SECRET_KEY is not set; running without recording results.");
  const sites = await rest("sites?select=url&order=id");
  const urls = [...new Set(sites.map((site) => site.url))];
  const rows = new Map();
  await pool(urls, async (url) => rows.set(url, await probe(url)));
  // Retry anything that failed once, slower, to ride out transient errors.
  const retry = urls.filter((url) => rows.get(url).status !== "ok");
  await pool(retry, async (url) => {
    const second = await probe(url, 25000);
    if (second.status === "ok" || rows.get(url).status === "warn") rows.set(url, second);
  });
  const results = [...rows].map(([url, row]) => ({ url, ...row }));
  let changes = [];
  if (!dryRun) {
    changes = await rest("rpc/record_site_checks", {
      method: "POST",
      body: JSON.stringify({ results, down_after: DOWN_AFTER }),
    });
    changes = changes.map((row) => ({ ...row, detail: rows.get(row.url)?.detail }));
  }
  report(rows, changes, urls.length);
  if (!dryRun) await openIssue(changes);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
