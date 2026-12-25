/** @jest-environment jsdom */

import { pageLabel, track } from "../../utils/events";
import { jsonp } from "../../utils/jsonp";

test("events use fixed labels and honor privacy signals", () => {
  window._hmt = [];
  track("search", "engine");
  Object.defineProperty(navigator, "doNotTrack", {
    configurable: true,
    value: "1",
  });
  track("outbound_click");
  Reflect.deleteProperty(navigator, "doNotTrack");
  Object.defineProperty(navigator, "globalPrivacyControl", {
    configurable: true,
    value: true,
  });
  track("page_view");
  Reflect.deleteProperty(navigator, "globalPrivacyControl");
  expect(window._hmt).toEqual([
    ["_trackEvent", "navigation", "search", "engine"],
  ]);
});

test("ad events carry only the placement id and honor privacy signals", () => {
  window._hmt = [];
  track("ad_view", "home-mid");
  track("ad_click", "category-top");
  Object.defineProperty(navigator, "globalPrivacyControl", {
    configurable: true,
    value: true,
  });
  track("ad_click", "home-mid");
  Reflect.deleteProperty(navigator, "globalPrivacyControl");
  expect(window._hmt).toEqual([
    ["_trackEvent", "ad", "ad_view", "home-mid"],
    ["_trackEvent", "ad", "ad_click", "category-top"],
  ]);
});

test("suggestions encode input and clean up callbacks on timeout", async () => {
  jest.useFakeTimers();
  try {
    const pending = jsonp("https://example.org/", { q: "a&cb=x" });
    const script = document.querySelector("script");
    const params = new URL(script.src).searchParams;
    expect(params.get("q")).toBe("a&cb=x");
    expect(params.getAll("cb")).toHaveLength(1);
    jest.advanceTimersByTime(4000);
    await expect(pending).resolves.toBeNull();
    expect(script.isConnected).toBe(false);
    expect(window[params.get("cb")]).toBeUndefined();
  } finally {
    jest.useRealTimers();
  }
});

test("page views use one fixed label per page type", () => {
  expect(pageLabel("/")).toBe("home");
  expect(pageLabel("/nav/dev")).toBe("category");
  expect(pageLabel("/tools/doc2x")).toBe("detail");
  expect(pageLabel("/topics")).toBe("topic");
  expect(pageLabel("/topics/pdf-tools")).toBe("topic");
  expect(pageLabel("/articles/doc2x")).toBe("article");
  expect(pageLabel("/me")).toBe("personal");
  expect(pageLabel("/about")).toBe("about");
  expect(pageLabel("/start")).toBe("start");
  expect(pageLabel("/promote")).toBe("promote");
  expect(pageLabel("/ask")).toBe("ask");
  expect(pageLabel("/ai")).toBe("ai");
  expect(pageLabel("/media")).toBe("home");
});
