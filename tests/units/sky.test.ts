/** @jest-environment jsdom */
import { bootScript, luminary, skyAt, type SkyMode } from "../../utils/sky";
import {
  doubleHour,
  lunarDate,
  lunarDay,
  moonPhase,
  seasonOf,
  solarTermIndex,
  solarTerms,
} from "../../utils/almanac";
import { poems } from "../../data/poems";
import { parseVisits, pushVisit } from "../../utils/recent";

const term = (y: number, m: number, d: number) =>
  solarTerms[solarTermIndex(new Date(y, m - 1, d))];

test("solar terms start on their published dates", () => {
  // Purple Mountain Observatory calendar dates.
  expect(term(2026, 2, 3)).toBe("大寒");
  expect(term(2026, 2, 4)).toBe("立春");
  expect(term(2026, 4, 5)).toBe("清明");
  expect(term(2026, 6, 21)).toBe("夏至");
  expect(term(2026, 9, 23)).toBe("秋分");
  expect(term(2026, 12, 21)).toBe("大雪");
  expect(term(2026, 12, 22)).toBe("冬至");
  expect(term(2024, 4, 4)).toBe("清明");
  expect(term(2025, 12, 21)).toBe("冬至");
});

test("every solar term has a couplet of matching lines and a season", () => {
  expect(Object.keys(poems)).toEqual([...solarTerms]);
  for (const { lines, author, title } of Object.values(poems)) {
    expect(lines[0].length).toBe(lines[1].length);
    expect(author && title).toBeTruthy();
  }
  expect([0, 6, 12, 18, 21].map(seasonOf)).toEqual([
    "spring",
    "summer",
    "autumn",
    "winter",
    "winter",
  ]);
});

test("two-hour periods, lunar days and the moon", () => {
  const at = (h: number) => doubleHour(new Date(2026, 0, 1, h));
  expect([23, 0, 1, 11, 12, 13, 22].map(at)).toEqual([
    "子时",
    "子时",
    "丑时",
    "午时",
    "午时",
    "未时",
    "亥时",
  ]);
  expect([1, 9, 10, 11, 19, 20, 21, 29, 30].map(lunarDay)).toEqual([
    "初一",
    "初九",
    "初十",
    "十一",
    "十九",
    "二十",
    "廿一",
    "廿九",
    "三十",
  ]);
  // Lunar new year 2026.
  expect(lunarDate(new Date(2026, 1, 17, 12))).toBe("正月初一");
  expect(lunarDate(new Date(2026, 11, 22, 12))).toBe("冬月十四");
  // Full moon 2026-01-03, new moon 2026-01-18.
  expect(moonPhase(Date.UTC(2026, 0, 3, 10))).toBeCloseTo(0.5, 1);
  const young = moonPhase(Date.UTC(2026, 0, 18, 20));
  expect(Math.min(young, 1 - young)).toBeLessThan(0.05);
});

test("the head script picks the same sky as skyAt", () => {
  const run = (hour: number, stored: Record<string, string>) => {
    const dataset: Record<string, string> = {};
    const clock = class {
      getHours() {
        return Math.floor(hour);
      }
      getMinutes() {
        return Math.round((hour % 1) * 60);
      }
    };
    new Function("document", "localStorage", "Date", bootScript)(
      { documentElement: { dataset } },
      stored,
      clock,
    );
    return dataset;
  };
  for (let hour = 0; hour < 24; hour += 0.25) {
    const { sky, skyMode, theme } = run(hour, {});
    expect(sky).toBe(skyAt(hour));
    expect(skyMode).toBe("auto");
    expect(theme).toBe(sky === "night" ? "dark" : "light");
  }
  // Choices made with the earlier light/dark switch still hold.
  expect(run(12, { theme: "dark" }).sky).toBe("night");
  expect(run(23, { theme: "light" }).sky).toBe("day");
  expect(run(23, { sky: "dawn", theme: "dark" }).sky).toBe("dawn");
  expect(run(12, { sky: "junk", compact: "yes" })).toMatchObject({
    sky: "day",
    compact: "yes",
  });
});

test("the sun and moon stay above the horizon", () => {
  for (const mode of ["auto", "dawn", "day", "dusk", "night"] as SkyMode[])
    for (let hour = 0; hour < 24; hour += 0.5) {
      const { x, y } = luminary(mode, hour);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(1);
      expect(y).toBeGreaterThanOrEqual(-1e-9);
    }
});

test("recent visits are validated, deduplicated and capped", () => {
  const visit = (n: number) => ({ url: "https://e.com/" + n, name: "N" + n });
  let list = [visit(1), visit(2)];
  list = pushVisit(list, visit(2));
  expect(list.map((v) => v.name)).toEqual(["N2", "N1"]);
  for (let i = 0; i < 20; i++) list = pushVisit(list, visit(i));
  expect(list).toHaveLength(12);
  expect(parseVisits("nope")).toEqual([]);
  expect(
    parseVisits(
      JSON.stringify([
        visit(1),
        { url: "javascript:alert(1)", name: "x" },
        { url: "https://a.com" },
        null,
      ]),
    ),
  ).toEqual([visit(1)]);
});
