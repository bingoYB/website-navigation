/** @jest-environment jsdom */

import { fireEvent, render } from "@testing-library/react";
// The Node build: the browser one needs MessageChannel, missing in jsdom.
import { renderToString } from "react-dom/server.node";
import { sites as catalog } from "../../data";
import { dailySites, dayKey } from "../../utils/dailySites";

// Jest has no "@/" alias here, so the component's imports are mocked by name.
let mockFavorites: { url: string }[] = [];
jest.mock(
  "@/state/catalog",
  () => ({ useLiveCategories: (list: unknown) => list }),
  { virtual: true },
);
jest.mock(
  "@/utils/dailySites",
  () => jest.requireActual("../../utils/dailySites"),
  { virtual: true },
);
jest.mock("@/utils/display", () => jest.requireActual("../../utils/display"), {
  virtual: true,
});
jest.mock("../../components/Favorites", () => ({
  useFavorites: () => ({ items: mockFavorites }),
}));
jest.mock("../../components/Luminary", () => {
  const { useEffect, useState } = jest.requireActual("react");
  return {
    useNow: () => {
      const [now, setNow] = useState();
      useEffect(() => setNow(new Date(2026, 11, 22, 10)), []);
      return now;
    },
  };
});
jest.mock("../../components/IntentLink", () => ({
  __esModule: true,
  default: (props: object) =>
    jest.requireActual("react").createElement("a", props),
}));
jest.mock("../../components/SiteIcon", () => ({
  __esModule: true,
  default: () => null,
  presentable: ({ desc }: { desc: string }) => desc.length >= 12,
}));

import DailySite from "../../components/DailySite";

const site = (id: string, disabled = false) => ({
  url: `https://${id}.example.com/`,
  name: id,
  desc: id + " 的说明",
  disabled,
});
const sites = ["a", "b", "c", "d"].map((id) => site(id));
const urls = (list: { url: string }[]) => list.map(({ url }) => url);
/** The tile with these sites in one group. */
const tile = (list: typeof sites) => (
  <DailySite
    categories={[{ id: "dev", sub: [{ title: "组", slug: "ai", item: list }] }]}
    verses={{ "dev/ai": "吹尽狂沙始到金", "tools/ai": "心有灵犀一点通" }}
  />
);
const deck = urls(dailySites(sites, "2026-12-22"));

describe("dailySites", () => {
  test("the day is the visitor's calendar day", () => {
    expect(dayKey(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
    expect(dayKey(new Date(2026, 0, 6, 0, 0))).toBe("2026-01-06");
  });

  test("keeps the order of a day when the catalog changes", () => {
    const next = [site("new"), ...sites.slice().reverse()];
    const order = urls(dailySites(next, "2026-12-22"));
    expect(order.filter((url) => url !== site("new").url)).toEqual(deck);
  });

  test("lists each open site once", () => {
    const order = dailySites([...sites, sites[0], site("x", true)], "d");
    expect(urls(order).sort()).toEqual(urls(sites));
  });

  test("sites that are not ready come last, in the same order", () => {
    const late = [deck[0], deck[2]];
    const order = dailySites(sites, "2026-12-22", (s) => !late.includes(s.url));
    expect(urls(order)).toEqual([deck[1], deck[3], ...late]);
  });

  test("a year of picks spreads over the catalog", () => {
    const picks = new Set(
      Array.from({ length: 365 }, (_, i) => {
        const day = dayKey(new Date(2027, 0, 1 + i));
        return dailySites(catalog, day)[0].url;
      }),
    );
    // About what a fair draw gives: n * (1 - e^(-365 / n)) different sites.
    const n = new Set(urls(catalog)).size;
    expect(picks.size).toBeGreaterThan(0.85 * n * (1 - Math.exp(-365 / n)));
  });
});

describe("DailySite", () => {
  beforeEach(() => {
    mockFavorites = [];
  });
  const shown = (container: HTMLElement) =>
    container.querySelector("a")?.getAttribute("href");

  test("the exported HTML has the heading but no site", () => {
    const html = renderToString(tile(sites));
    expect(html).toContain("今日指路");
    expect(html).not.toMatch(/data-outbound|data-ad-slot|吹尽狂沙/);
  });

  test("shows the site of the day and steps through the others", () => {
    const { container, getByRole } = render(tile(sites));
    const link = container.querySelector("a");
    expect(shown(container)).toBe(deck[0]);
    expect(link?.dataset.outbound).toBeTruthy();
    expect(link?.getAttribute("rel")).toBe("nofollow noopener noreferrer");
    expect(getByRole("status").textContent).toBe("");
    const seen = deck.map(() => {
      fireEvent.click(getByRole("button", { name: "换一个" }));
      return shown(container);
    });
    expect(seen).toEqual([...deck.slice(1), deck[0]]);
    expect(getByRole("status").textContent).toBeTruthy();
  });

  test("shows the verse of the site's group and the way to the sticks", () => {
    const { container, getByText } = render(tile(sites));
    expect(container.querySelector(".daily-verse")?.textContent).toBe(
      "吹尽狂沙始到金",
    );
    expect(getByText("抽签").getAttribute("href")).toBe("/ask");
  });

  test("starts with a site that is ready to be shown", () => {
    const desc = "在线压缩图片，可以对比压缩前后的画质。";
    const complete = { ...site("complete"), desc };
    const { container } = render(tile([...sites, complete]));
    expect(shown(container)).toBe(complete.url);
  });

  test("skips favorites unless everything is a favorite", () => {
    mockFavorites = [{ url: deck[0] }];
    expect(shown(render(tile(sites)).container)).toBe(deck[1]);
    mockFavorites = sites;
    expect(shown(render(tile(sites)).container)).toBe(deck[0]);
  });
});
