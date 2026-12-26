import { supabaseKey, supabaseUrl } from "./config";

// First-party daily counters: fixed labels in, one total per day and label in
// the database. Called by track() in utils/events.ts, which checks DNT and GPC.
// The labels must match the whitelist in the newest migration that defines
// count_events().

type Count = { m: string; l: string; undo?: () => void };
/** Days (YYYY-MM-DD) of the last visit and the last real use, nothing else. */
type Dates = { visit?: string; use?: string };

const datesKey = "stats.v1";
const offKey = "stats.off";
const sessionKey = "stats.session";
const batchSize = 20;

const metrics: Record<string, string> = {
  page_view: "page",
  search: "search",
  search_no_result: "search_empty",
  outbound_click: "click",
  ad_view: "ad_view",
  ad_click: "ad_click",
  action: "action",
};
const uses = ["outbound_click", "search", "favorite_change"];

/** The day everywhere is the one in China, as in the database. */
export function chinaDay(now = Date.now()) {
  return new Date(now + 8 * 3600 * 1000).toISOString().slice(0, 10);
}

/** Label of the first page of a session: one of the site's own routes. */
export function landingLabel(pathname: string) {
  const path = pathname.replace(/(.)\/$/, "$1") || "/";
  return /^\/((me|about|ask|ai|start|promote|topics|articles)?|(nav|topics|articles|tools)\/[a-z0-9-]{1,64})$/.test(
    path,
  )
    ? path
    : "other";
}

// First match wins: Gemini is an assistant, not Google Search.
const sources: [string, RegExp][] = [
  [
    "ai",
    /(^|\.)(chatgpt\.com|openai\.com|perplexity\.ai|claude\.ai|gemini\.google\.com|copilot\.microsoft\.com|grok\.com|poe\.com|kimi\.com|kimi\.ai|kimi\.moonshot\.cn|doubao\.com|deepseek\.com|yuanbao\.tencent\.com|qianwen\.com|tongyi\.com|metaso\.cn)$/,
  ],
  ["google", /(^|\.)google\.[a-z.]+$/],
  ["bing", /(^|\.)bing\.com$/],
  ["baidu", /(^|\.)baidu\.com$/],
  ["so", /(^|\.)so\.com$/],
  ["sogou", /(^|\.)sogou\.com$/],
  ["github", /(^|\.)github\.com$/],
  ["v2ex", /(^|\.)v2ex\.com$/],
  ["zhihu", /(^|\.)zhihu\.com$/],
  ["juejin", /(^|\.)juejin\.(cn|im)$/],
  [
    "social",
    /(^|\.)(weibo\.(com|cn)|weixin\.qq\.com|qzone\.qq\.com|xiaohongshu\.com|douyin\.com|bilibili\.com|douban\.com|x\.com|twitter\.com|t\.co|t\.me|facebook\.com|instagram\.com|linkedin\.com|reddit\.com|youtube\.com|discord\.com)$/,
  ],
];

/**
 * Where a session came from. Null when it continues one of this site, such as
 * a link opened in a new tab.
 */
export function sourceLabel(search: string, referrer: string, host: string) {
  const params = new URLSearchParams(search);
  const ref = [params.get("ref"), params.get("utm_source")].find((value) =>
    /^[a-z0-9-]{2,24}$/.test(value ?? ""),
  );
  if (ref) return "ref:" + ref;
  if (!referrer) return "direct";
  let from: string;
  try {
    from = new URL(referrer).hostname;
  } catch {
    return "other";
  }
  if (from === host) return null;
  return sources.find(([, pattern]) => pattern.test(from))?.[0] ?? "other";
}

/** Local and preview copies are not counted. */
export function countedHost(hostname: string) {
  return !/^(localhost|127\.0\.0\.1)$|\.(workers|pages)\.dev$/.test(hostname);
}

/** False for automated browsers, local copies and browsers that opted out. */
export function countingAllowed() {
  try {
    return (
      !navigator.webdriver &&
      countedHost(location.hostname) &&
      localStorage.getItem(offKey) === null
    );
  } catch {
    // Without storage every page would look like a first visit.
    return false;
  }
}

function readDates(): Dates {
  try {
    return JSON.parse(localStorage.getItem(datesKey)) ?? {};
  } catch {
    return {};
  }
}

function writeDates(dates: Dates) {
  try {
    localStorage.setItem(datesKey, JSON.stringify(dates));
    return true;
  } catch {
    return false;
  }
}

let queue: Count[] = [];
let page = "home";
let first: { source: string | null; landing: string } | undefined;
let person = false;

/** Counts the first visit or use of the day, of the month and ever. */
function mark(kind: keyof Dates) {
  const today = chinaDay();
  const dates = readDates();
  const last = String(dates[kind] ?? "");
  if (last === today || !writeDates({ ...dates, [kind]: today })) return;
  const [day, month, ever] =
    kind === "visit"
      ? ["day", "month", "new"]
      : ["active", "active_month", "active_new"];
  // A count that never arrived is due again on the next page.
  const undo = () => writeDates({ ...readDates(), [kind]: last });
  queue.push({ m: "visitor", l: day, undo });
  if (last.slice(0, 7) !== today.slice(0, 7))
    queue.push({ m: "visitor", l: month });
  if (!last) queue.push({ m: "visitor", l: ever });
}

/** Sends what is queued, once: a batch that fails is dropped. */
function send() {
  const counts = queue;
  queue = [];
  if (!countingAllowed()) return;
  for (let i = 0; i < counts.length; i += batchSize) {
    const batch = counts.slice(i, i + batchSize);
    fetch(supabaseUrl + "/rest/v1/rpc/count_events", {
      method: "POST",
      headers: { apikey: supabaseKey, "Content-Type": "application/json" },
      body: JSON.stringify({ events: batch.map(({ m, l }) => ({ m, l })) }),
      keepalive: true,
    })
      .then((response) => response.ok)
      .catch(() => false)
      .then((ok) => {
        if (!ok) batch.forEach((count) => count.undo?.());
      });
  }
}

const signs = ["pointermove", "pointerdown", "touchstart", "keydown", "scroll"];
const listening = { capture: true, passive: true };
let dwell: ReturnType<typeof setTimeout> | undefined;

/** Runs at the first sign of a person; until then nothing is stored or sent. */
function meet() {
  if (person) return;
  person = true;
  clearTimeout(dwell);
  signs.forEach((sign) => removeEventListener(sign, meet, listening));
  if (!countingAllowed()) return;
  mark("visit");
  try {
    if (!sessionStorage.getItem(sessionKey)) {
      sessionStorage.setItem(sessionKey, "1");
      if (first?.source)
        queue.push(
          { m: "source", l: first.source },
          { m: "landing", l: first.landing },
        );
    }
  } catch {}
  setTimeout(send, 1000);
}

function watch() {
  if (document.visibilityState === "hidden") {
    clearTimeout(dwell);
    if (person) send();
  } else if (!person) dwell = setTimeout(meet, 5000);
}

function start() {
  first = {
    source: sourceLabel(location.search, document.referrer, location.hostname),
    landing: landingLabel(
      location.pathname.slice((process.env.NEXT_PUBLIC_BASE_PATH || "").length),
    ),
  };
  signs.forEach((sign) => addEventListener(sign, meet, listening));
  document.addEventListener("visibilitychange", watch);
  watch();
}

/** Counts one event of track(). */
export function count(event: string, label: string) {
  if (!countingAllowed()) return;
  if (!first) start();
  if (event === "page_view") page = label;
  if (metrics[event])
    queue.push({
      m: metrics[event],
      l: event === "outbound_click" ? page : label,
    });
  if (uses.includes(event)) {
    meet();
    mark("use");
  }
  if (!person) return;
  // A tab can stay open past midnight.
  mark("visit");
  if (queue.length >= batchSize) send();
}

/** Keeps this browser out of the counters; set for admins by /admin. */
export function stopCounting() {
  try {
    localStorage.setItem(offKey, "1");
  } catch {}
}
