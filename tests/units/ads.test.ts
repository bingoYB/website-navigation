import config from "../../data/ads.json";
import { creatives } from "../../data/ads";
import { demoAds } from "../../data/ads.demo";
import {
  adFree,
  placementIds,
  placements,
  type PlacementId,
} from "../../data/placements";
import {
  adsSchema,
  hashSeed,
  instant,
  isActive,
  parseAds,
  pickCreatives,
  reservedCount,
  seededRandom,
  type Creative,
  type CreativeInput,
} from "../../utils/ads";

const banner = {
  id: "a",
  slot: "home-mid",
  kind: "banner",
  label: "广告",
  title: "示例",
  url: "https://example.org/",
} satisfies CreativeInput;
const tile = {
  ...banner,
  slot: "home-hero",
  kind: "tile",
  image: "/sponsors/tile.png",
} satisfies CreativeInput;
const at = (value: string) => Date.parse(value);
const parse = (list: CreativeInput[]) => parseAds(list);
const sequence = (...values: number[]) => () => values.shift() ?? 0;

test("shipped config is empty and normal builds carry no demo creatives", () => {
  expect(config).toEqual([]);
  expect(creatives).toEqual([]);
});

test("placements register the nine live slots and the reserved ones", () => {
  const live = placementIds.filter((id) => placements[id].live);
  expect(live).toEqual([
    "home-hero",
    "home-mid",
    "category-top",
    "category-inline",
    "guide-end",
    "sidebar-foot",
    "footer-text",
    "topic-end",
    "article-end",
  ]);
  expect(placements["category-top"]).toMatchObject({ format: "cards", max: 4 });
  for (const id of placementIds) {
    const { format, kinds } = placements[id];
    expect(kinds).toContain(format === "cards" ? "card" : format);
    if (format !== "banner") expect(kinds).not.toContain("network");
  }
});

test("demo creatives are valid and fill every live slot", () => {
  const demo = parseAds(demoAds);
  for (const id of placementIds) {
    const count = demo.filter((c) => c.slot === id).length;
    expect(count).toBe(placements[id].live ? placements[id].max : 0);
  }
  demo.forEach((c) => expect("url" in c && c.url).toMatch(/ads-demo=/));
});

test("schema accepts each kind and rejects unsafe or misplaced creatives", () => {
  expect(
    parse([
      { ...banner, desc: "说明", image: "/brand/mountain.svg", weight: 2 },
      { ...banner, id: "b", slot: "footer-text", kind: "text", label: "赞助" },
      { ...banner, id: "c", slot: "category-top", kind: "card", label: "推广" },
      {
        id: "d",
        slot: "guide-end",
        kind: "network",
        label: "广告",
        provider: "example",
        client: "pub-1",
        unit: "42",
      },
      { ...tile, id: "e" },
    ]),
  ).toHaveLength(5);
  for (const invalid of [
    { url: "http://example.org/" },
    { url: "javascript:alert(1)" },
    { url: "https://user:secret@example.org/" },
    { image: "//tracker.example/pixel.gif" },
    { image: "/ads/../secret" },
    { slot: "nowhere" },
    { label: "热门" },
    { kind: "card" },
    { slot: "footer-text", kind: "text", desc: "text ads take no desc" },
    { title: "一二三四五六七八九十一二三四五六七八九十一二三四五" },
    { titel: "typo" },
    { weight: -1 },
    { start: "2026-12-20", end: "2026-12-19" },
    { start: "tomorrow" },
  ]) {
    expect(adsSchema.safeParse([{ ...banner, ...invalid }]).success).toBe(false);
  }
  expect(adsSchema.safeParse([banner, banner]).success).toBe(false);
  // A tile is its picture, and only the home stage has a frame for it.
  for (const invalid of [
    { image: undefined },
    { slot: "home-mid" },
    { title: "一二三四五六七八九十一二三四" },
  ]) {
    expect(adsSchema.safeParse([{ ...tile, ...invalid }]).success).toBe(false);
  }
  expect(() => parse([{ ...banner, slot: "sidebar-foot" }])).toThrow(
    /sidebar-foot 不接受 banner/,
  );
});

test("dates are Beijing calendar days and end dates are inclusive", () => {
  expect(instant("2026-12-20", "start")).toBe(at("2026-12-19T16:00:00Z"));
  expect(instant("2026-12-20", "end")).toBe(at("2026-12-20T16:00:00Z"));
  expect(instant("2026-12-20T09:30:00+08:00", "end")).toBe(
    at("2026-12-20T01:30:00Z"),
  );
  const [ad] = parse([{ ...banner, start: "2026-12-20", end: "2026-12-20" }]);
  expect(isActive(ad, at("2026-12-19T15:59:59Z"))).toBe(false);
  expect(isActive(ad, at("2026-12-19T16:00:00Z"))).toBe(true);
  expect(isActive(ad, at("2026-12-20T15:59:59Z"))).toBe(true);
  expect(isActive(ad, at("2026-12-20T16:00:00Z"))).toBe(false);
  const [paused] = parse([{ ...banner, weight: 0 }]);
  expect(isActive(paused, 0)).toBe(false);
});

describe("pickCreatives", () => {
  const now = at("2026-12-20T04:00:00Z");
  const cards: Creative[] = parse(
    ["a", "b", "c", "d", "e"].map((id) => ({
      ...banner,
      id,
      slot: "category-top",
      kind: "card",
      label: "推广",
    })),
  );
  const pick = (
    list: readonly Creative[],
    slot: PlacementId,
    random = seededRandom(1),
  ) => pickCreatives(list, { slot, now, random }).map((c) => c.id);

  test("keeps the slot, the time window and the placement maximum", () => {
    const list = parse([
      { ...banner, id: "old", end: "2026-12-19" },
      { ...banner, id: "soon", start: "2026-12-21" },
      { ...banner, id: "live", start: "2026-12-20", end: "2026-12-20" },
      { ...banner, id: "other", slot: "guide-end" },
    ]);
    expect(pick(list, "home-mid")).toEqual(["live"]);
    expect(pick(list, "category-inline")).toEqual([]);
    const picked = pick(cards, "category-top");
    expect(picked).toHaveLength(4);
    expect(new Set(picked).size).toBe(4);
  });

  test("draws by weight", () => {
    const list = parse([
      { ...banner, id: "light", weight: 1 },
      { ...banner, id: "heavy", weight: 3 },
    ]);
    expect(pick(list, "home-mid", sequence(0.2))).toEqual(["light"]);
    expect(pick(list, "home-mid", sequence(0.3))).toEqual(["heavy"]);
    expect(pick(list, "home-mid", sequence(0.999))).toEqual(["heavy"]);
    const counts = { light: 0, heavy: 0 };
    const random = seededRandom(7);
    for (let i = 0; i < 4000; i++) counts[pick(list, "home-mid", random)[0]]++;
    expect(counts.heavy / counts.light).toBeGreaterThan(2.6);
    expect(counts.heavy / counts.light).toBeLessThan(3.4);
  });

  test("seeded picks are stable and accept filters creatives", () => {
    expect(pick(cards, "category-top", seededRandom(42))).toEqual(
      pick(cards, "category-top", seededRandom(42)),
    );
    const list = parse([
      {
        id: "net",
        slot: "home-mid",
        kind: "network",
        label: "广告",
        provider: "example",
        client: "c",
        unit: "u",
      },
    ]);
    expect(
      pickCreatives(list, {
        slot: "home-mid",
        now,
        random: Math.random,
        accept: (c) => c.kind !== "network",
      }),
    ).toEqual([]);
  });
});

test("reserved boxes follow the build-time window and the maximum", () => {
  const list = parse([
    { ...banner, id: "gone", slot: "guide-end", end: "2026-12-19" },
    { ...banner, id: "paused", slot: "category-inline", weight: 0 },
    { ...banner, id: "live" },
    ...["a", "b", "c", "d", "e"].map((id) => ({
      ...banner,
      id,
      slot: "category-top" as const,
      kind: "card" as const,
    })),
  ]);
  expect(reservedCount(list, "guide-end", at("2026-12-20T00:00:00Z"))).toBe(0);
  expect(reservedCount(list, "guide-end", at("2026-12-01T00:00:00Z"))).toBe(1);
  expect(reservedCount(list, "guide-end")).toBe(1);
  expect(reservedCount(list, "category-inline")).toBe(0);
  expect(reservedCount(list, "home-mid", at("2026-12-20T00:00:00Z"))).toBe(1);
  expect(reservedCount(list, "category-top")).toBe(4);
  expect(reservedCount(list, "footer-text")).toBe(0);
});

test("seeded random is deterministic and spread across slots", () => {
  const a = seededRandom(hashSeed("home-mid"));
  const b = seededRandom(hashSeed("home-mid"));
  const values = Array.from({ length: 5 }, a);
  expect(values).toEqual(Array.from({ length: 5 }, b));
  values.forEach((v) => expect(v).toBeGreaterThanOrEqual(0));
  values.forEach((v) => expect(v).toBeLessThan(1));
  expect(hashSeed("home-mid")).not.toBe(hashSeed("guide-end"));
});

test("the admin console stays ad-free", () => {
  expect(adFree("/admin")).toBe(true);
  expect(adFree("/admin/users")).toBe(true);
  expect(adFree("/me")).toBe(true);
  expect(adFree("/administrator")).toBe(false);
  expect(adFree("/")).toBe(false);
  expect(adFree(null)).toBe(false);
});
