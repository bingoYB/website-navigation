// Small Chinese almanac for the home page: solar terms, two-hour periods,
// the lunar date and the moon phase. Pure functions, no network.

export const solarTerms = [
  "立春",
  "雨水",
  "惊蛰",
  "春分",
  "清明",
  "谷雨",
  "立夏",
  "小满",
  "芒种",
  "夏至",
  "小暑",
  "大暑",
  "立秋",
  "处暑",
  "白露",
  "秋分",
  "寒露",
  "霜降",
  "立冬",
  "小雪",
  "大雪",
  "冬至",
  "小寒",
  "大寒",
] as const;
export type SolarTerm = (typeof solarTerms)[number];
export type Season = "spring" | "summer" | "autumn" | "winter";

const rad = Math.PI / 180;
const sin = (degrees: number) => Math.sin(degrees * rad);
const wrap = (degrees: number) => ((degrees % 360) + 360) % 360;

/** Apparent ecliptic longitude of the sun in degrees (Meeus, low precision). */
export function sunLongitude(time: number) {
  const t = (time / 86400000 + 2440587.5 - 2451545) / 36525;
  const mean = 280.46646 + 36000.76983 * t;
  const anomaly = 357.52911 + 35999.05029 * t;
  const center =
    (1.914602 - 0.004817 * t) * sin(anomaly) +
    0.019993 * sin(2 * anomaly) +
    0.000289 * sin(3 * anomaly);
  return wrap(mean + center - 0.00569 - 0.00478 * sin(125.04 - 1934.136 * t));
}

/** Index into `solarTerms` for a calendar day. A term starts on the day it
    falls in Beijing time, so the sun is read at the end of that day. */
export function solarTermIndex(date: Date) {
  const dayEnd = Date.UTC(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    16,
  );
  return Math.floor(wrap(sunLongitude(dayEnd) - 315) / 15);
}

const seasons: Season[] = ["spring", "summer", "autumn", "winter"];
export const seasonOf = (term: number) => seasons[Math.floor(term / 6)];

const branches = "子丑寅卯辰巳午未申酉戌亥";
/** Traditional two-hour period, e.g. 未时 for 13:00–14:59. */
export const doubleHour = (date: Date) =>
  branches[Math.floor(((date.getHours() + 1) % 24) / 2)] + "时";

const digits = "十一二三四五六七八九";
/** 初一 … 初十, 十一 … 二十, 廿一 … 三十. */
export function lunarDay(day: number) {
  if (day === 10) return "初十";
  if (day === 20) return "二十";
  if (day === 30) return "三十";
  return ["初", "十", "廿"][Math.floor(day / 10)] + digits[day % 10];
}

/** Lunar month and day, or "" where the Chinese calendar is unavailable. */
export function lunarDate(date: Date) {
  try {
    const parts = new Intl.DateTimeFormat("zh-CN-u-ca-chinese", {
      month: "long",
      day: "numeric",
    }).formatToParts(date);
    const month = parts.find((part) => part.type === "month")?.value ?? "";
    const day = Number(parts.find((part) => part.type === "day")?.value);
    if (!month.endsWith("月") || !(day >= 1 && day <= 30)) return "";
    // The last two months go by their traditional names.
    return (
      month
        .replace(/^(闰?)一月/, "$1正月")
        .replace("十一月", "冬月")
        .replace("十二月", "腊月") + lunarDay(day)
    );
  } catch {
    return "";
  }
}

/** Moon phase: 0 new, 0.25 first quarter, 0.5 full, 0.75 last quarter. */
export function moonPhase(time: number) {
  const age = (time - Date.UTC(2000, 0, 6, 18, 14)) / 86400000 / 29.530588853;
  return age - Math.floor(age);
}

/** SVG path of the lit part of a moon with the given radius at 0,0. */
export function moonPath(phase: number, r: number) {
  const waxing = phase < 0.5;
  // Terminator: an ellipse whose width shrinks to 0 at the quarters.
  const k = Math.cos(2 * Math.PI * phase);
  const rx = Math.abs(k) * r;
  const outer = waxing ? 1 : 0;
  const inner = k > 0 === waxing ? 0 : 1;
  return `M0 ${-r}A${r} ${r} 0 0 ${outer} 0 ${r}A${rx.toFixed(2)} ${r} 0 0 ${inner} 0 ${-r}Z`;
}
