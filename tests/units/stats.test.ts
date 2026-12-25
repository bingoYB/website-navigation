/**
 * @jest-environment jsdom
 * @jest-environment-options {"url": "https://nav.example.org/tools/doc2x?ref=v2ex-post"}
 */

import { readFileSync, readdirSync } from "node:fs";
import { placementIds } from "../../data/placements";
import { chinaDay, countedHost, landingLabel, sourceLabel } from "../../utils/stats";

const referrers = [
  "https://www.google.com/",
  "https://bing.com/",
  "https://baidu.com/",
  "https://so.com/",
  "https://sogou.com/",
  "https://github.com/",
  "https://v2ex.com/",
  "https://zhihu.com/",
  "https://juejin.cn/",
  "https://weibo.com/",
  "https://chatgpt.com/",
];

type Sent = { m: string; l: string };

const fetchMock = jest.fn();
let events: typeof import("../../utils/events");
let stats: typeof import("../../utils/stats");
let visibility = "visible";
let listeners: [EventTarget, string, EventListener, unknown][] = [];

/** A fresh page load: module state is gone, browser storage stays. */
function load() {
  for (const [target, ...args] of listeners)
    target.removeEventListener(args[0], args[1], args[2] as boolean);
  listeners = [];
  // clearAllTimers() also turns the clock back.
  const now = Date.now();
  jest.clearAllTimers();
  jest.setSystemTime(now);
  jest.isolateModules(() => {
    events = require("../../utils/events");
    stats = require("../../utils/stats");
  });
}
function open(label: "home" | "detail" = "detail") {
  load();
  events.track("page_view", label);
}
function touch() {
  window.dispatchEvent(new Event("pointerdown"));
}
function show(state: "visible" | "hidden") {
  visibility = state;
  document.dispatchEvent(new Event("visibilitychange"));
}
const batches = (): Sent[][] =>
  fetchMock.mock.calls.map(([, init]) => JSON.parse(init.body).events);
const sent = () =>
  batches()
    .flat()
    .map(({ m, l }) => m + ":" + l);
/** Sends what is queued, as when the tab is left, and returns all labels. */
async function leave() {
  show("hidden");
  await jest.advanceTimersByTimeAsync(0);
  show("visible");
  const labels = sent();
  fetchMock.mockClear();
  return labels;
}
function override(target: object, name: string, value: unknown) {
  Object.defineProperty(target, name, { configurable: true, value });
}

beforeEach(() => {
  jest.useFakeTimers({ now: new Date("2026-12-24T04:00:00Z") });
  localStorage.clear();
  sessionStorage.clear();
  visibility = "visible";
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    get: () => visibility,
  });
  fetchMock.mockReset().mockResolvedValue({ ok: true });
  global.fetch = fetchMock;
  for (const target of [window, document]) {
    const add = EventTarget.prototype.addEventListener;
    jest
      .spyOn(target, "addEventListener")
      .mockImplementation((...args: unknown[]) => {
        listeners.push([target, args[0] as string, args[1] as EventListener, args[2]]);
        return add.apply(target, args as Parameters<typeof add>);
      });
  }
});
afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test("the day is the one in China", () => {
  expect(chinaDay(Date.parse("2026-12-31T15:59:59Z"))).toBe("2026-12-31");
  expect(chinaDay(Date.parse("2026-12-31T16:00:00Z"))).toBe("2027-01-01");
});

test("landing pages are the site's own routes", () => {
  for (const path of [
    "/",
    "/me",
    "/about",
    "/ask",
    "/ai",
    "/start",
    "/promote",
    "/topics",
    "/articles",
    "/nav/dev",
    "/topics/pdf-tools",
    "/articles/doc2x",
    "/tools/doc2x",
  ])
    expect(landingLabel(path)).toBe(path);
  expect(landingLabel("/about/")).toBe("/about");
  expect(landingLabel("")).toBe("/");
  for (const path of ["/admin", "/nav", "/tools/a/b", "/tools/A%20b", "/x"])
    expect(landingLabel(path)).toBe("other");
});

test("sources are fixed labels and never contain the referrer", () => {
  const from = (referrer: string, search = "") =>
    sourceLabel(search, referrer, "nav.example.org");
  expect(from("")).toBe("direct");
  expect(from("https://www.google.com.hk/")).toBe("google");
  expect(from("android-app://com.google.android.googlequicksearchbox/")).toBe(
    "google",
  );
  expect(from("https://cn.bing.com/search?q=secret")).toBe("bing");
  expect(from("https://www.baidu.com/link?url=x")).toBe("baidu");
  expect(from("https://www.so.com/")).toBe("so");
  expect(from("https://www.sogou.com/")).toBe("sogou");
  expect(from("https://github.com/bingoYB")).toBe("github");
  expect(from("https://www.v2ex.com/t/1")).toBe("v2ex");
  expect(from("https://link.zhihu.com/?target=x")).toBe("zhihu");
  expect(from("https://juejin.cn/")).toBe("juejin");
  expect(from("https://t.co/abc")).toBe("social");
  expect(from("https://chatgpt.com/")).toBe("ai");
  expect(from("https://gemini.google.com/")).toBe("ai");
  expect(from("https://www.doubao.com/chat/1")).toBe("ai");
  expect(from("https://netflix.com/")).toBe("other");
  expect(from("https://notgithub.com/")).toBe("other");
  expect(from("not a url")).toBe("other");
  // A link of this site opened in a new tab continues the visit.
  expect(from("https://nav.example.org/about")).toBeNull();
  expect(from("https://www.google.com/", "?ref=ruanyf-weekly")).toBe(
    "ref:ruanyf-weekly",
  );
  expect(from("", "?ref=Bad Value&utm_source=hello-github")).toBe(
    "ref:hello-github",
  );
  expect(from("", "?ref=x")).toBe("direct");
  expect(from("", "?ref=" + "a".repeat(25))).toBe("direct");
});

test("a first visit is counted once per day, month and browser", async () => {
  open();
  touch();
  expect(await leave()).toEqual([
    "page:detail",
    "visitor:day",
    "visitor:month",
    "visitor:new",
    "source:ref:v2ex-post",
    "landing:/tools/doc2x",
  ]);
  // Same session, same day.
  open("home");
  touch();
  expect(await leave()).toEqual(["page:home"]);
  // New session, next day.
  sessionStorage.clear();
  jest.setSystemTime(new Date("2026-12-25T04:00:00Z"));
  open("home");
  touch();
  expect(await leave()).toEqual([
    "page:home",
    "visitor:day",
    "source:ref:v2ex-post",
    "landing:/tools/doc2x",
  ]);
  // Next month.
  jest.setSystemTime(new Date("2027-01-01T04:00:00Z"));
  open("home");
  touch();
  expect(await leave()).toEqual(["page:home", "visitor:day", "visitor:month"]);
  expect(JSON.parse(localStorage.getItem("stats.v1"))).toEqual({
    visit: "2027-01-01",
  });
});

test("a tab left open past midnight counts the new day", async () => {
  open("home");
  touch();
  await leave();
  jest.setSystemTime(new Date("2026-12-24T16:30:00Z"));
  events.track("page_view", "about");
  expect(await leave()).toEqual(["page:about", "visitor:day"]);
});

test("the first real use of the day marks the visitor as active", async () => {
  open("home");
  touch();
  await leave();
  events.track("action", "submit_open");
  expect(await leave()).toEqual(["action:submit_open"]);
  events.track("outbound_click");
  events.track("search", "engine");
  events.track("search_no_result");
  events.track("favorite_change");
  events.track("action", "favorite_add");
  events.track("ad_click", "home-mid");
  expect(await leave()).toEqual([
    "click:home",
    "visitor:active",
    "visitor:active_month",
    "visitor:active_new",
    "search:engine",
    "search_empty:local",
    "action:favorite_add",
    "ad_click:home-mid",
  ]);
});

test("new events stay out of Baidu", () => {
  window._hmt = [];
  open("home");
  events.track("favorite_change");
  events.track("action", "favorite_add");
  events.track("outbound_click");
  expect(window._hmt).toEqual([
    ["_trackEvent", "navigation", "page_view", "home"],
    ["_trackEvent", "navigation", "outbound_click", "local"],
  ]);
  delete window._hmt;
});

test("nothing is stored or sent before a sign of a person", async () => {
  open();
  await jest.advanceTimersByTimeAsync(4000);
  expect(await leave()).toEqual([]);
  expect(localStorage.length + sessionStorage.length).toBe(0);
  // Being hidden restarts the wait.
  await jest.advanceTimersByTimeAsync(4000);
  expect(localStorage.length).toBe(0);
  await jest.advanceTimersByTimeAsync(1000);
  expect(localStorage.length).toBe(1);
  expect(fetchMock).not.toHaveBeenCalled();
  await jest.advanceTimersByTimeAsync(1000);
  expect(sent()).toContain("visitor:new");
});

test.each(["pointermove", "touchstart", "keydown", "scroll"])(
  "%s is a sign of a person",
  async (sign) => {
    open();
    window.dispatchEvent(new Event(sign));
    await jest.advanceTimersByTimeAsync(1000);
    expect(sent()).toContain("visitor:day");
  },
);

test("privacy signals, robots and opted-out browsers are not counted", async () => {
  async function silent() {
    open();
    touch();
    events.track("outbound_click");
    await jest.advanceTimersByTimeAsync(10000);
    expect(await leave()).toEqual([]);
    expect(localStorage.getItem("stats.v1")).toBeNull();
  }
  for (const [name, value] of [
    ["doNotTrack", "1"],
    ["globalPrivacyControl", true],
    ["webdriver", true],
  ] as const) {
    override(navigator, name, value);
    await silent();
    Reflect.deleteProperty(navigator, name);
  }
  localStorage.setItem("stats.off", "1");
  await silent();
});

test("an admin's browser drops what it has not sent yet", async () => {
  open();
  touch();
  stats.stopCounting();
  await jest.advanceTimersByTimeAsync(1000);
  expect(fetchMock).not.toHaveBeenCalled();
});

test("local and preview hosts are not counted", () => {
  for (const host of [
    "localhost",
    "127.0.0.1",
    "nav.someone.workers.dev",
    "branch.nav.pages.dev",
  ])
    expect(countedHost(host)).toBe(false);
  for (const host of ["nav.imbingo.top", "workers.dev.example.org"])
    expect(countedHost(host)).toBe(true);
});

test("batches hold at most 20 events and use keepalive", async () => {
  open("home");
  for (let i = 0; i < 30; i++) events.track("ad_view", "home-mid");
  touch();
  await jest.advanceTimersByTimeAsync(1000);
  expect(batches().map((batch) => batch.length)).toEqual([20, 16]);
  const [url, init] = fetchMock.mock.calls[0];
  expect(url).toMatch(/\/rest\/v1\/rpc\/count_events$/);
  expect(init).toMatchObject({ method: "POST", keepalive: true });
  expect(init.headers.apikey).toBeTruthy();
  // Later events wait for the tab to be hidden, or for a full batch.
  fetchMock.mockClear();
  for (let i = 0; i < 19; i++) events.track("ad_view", "home-mid");
  await jest.advanceTimersByTimeAsync(60000);
  expect(fetchMock).not.toHaveBeenCalled();
  events.track("ad_view", "home-mid");
  expect(batches().map((batch) => batch.length)).toEqual([20]);
});

test("a failed batch is silent, not retried, and the visit stays due", async () => {
  for (const failure of [
    () => Promise.resolve({ ok: false, status: 404 }),
    () => Promise.reject(new TypeError("Failed to fetch")),
  ]) {
    localStorage.clear();
    fetchMock.mockImplementation(failure);
    open("home");
    touch();
    await jest.advanceTimersByTimeAsync(60000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    fetchMock.mockReset().mockResolvedValue({ ok: true });
    open("home");
    touch();
    expect(await leave()).toEqual([
      "page:home",
      "visitor:day",
      "visitor:month",
      "visitor:new",
    ]);
  }
});

test("the database accepts every label the site can send", () => {
  // The newest migration that defines count_events() is the one in force.
  const folder = "supabase/migrations/";
  const sql = readdirSync(folder)
    .sort()
    .map((file) => readFileSync(folder + file, "utf8"))
    .findLast((text) => text.includes("function public.count_events("));
  const allowed = (metric: string) =>
    [
      ...sql
        .match(new RegExp(`when '${metric}' then e\\.label in\\s*\\(([^)]*)\\)`))[1]
        .matchAll(/'([^']+)'/g),
    ].map((match) => match[1]);
  expect(allowed("ad_view")).toEqual([...placementIds]);
  expect(allowed("ad_click")).toEqual([...placementIds]);
  expect(allowed("page")).toEqual(allowed("click"));
  for (const path of allowed("landing")) {
    const label = path === "other" ? "/admin" : path;
    expect(landingLabel(label)).toBe(path);
  }
  for (const referrer of ["", "x", ...referrers])
    expect(allowed("source")).toContain(sourceLabel("", referrer, ""));
  const { pageLabel } = jest.requireActual("../../utils/events");
  for (const path of [
    "/",
    "/nav/dev",
    "/tools/doc2x",
    "/topics",
    "/articles",
    "/me",
    "/about",
    "/ask",
    "/ai",
    "/start",
    "/promote",
  ])
    expect(allowed("page")).toContain(pageLabel(path));
  const actions = readdirSync("components", { recursive: true })
    .map(String)
    .filter((file) => file.endsWith(".tsx"))
    .flatMap((file) => [
      ...readFileSync("components/" + file, "utf8").matchAll(
        /track\("action", "([^"]+)"/g,
      ),
    ])
    .map((match) => match[1]);
  expect(actions).toEqual(expect.arrayContaining(["promote_mail", "ask_draw"]));
  for (const action of actions) expect(allowed("action")).toContain(action);
});
