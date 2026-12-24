import type { Site } from "../data/schema";
import { hashSeed } from "./ads";

/** Calendar day in the visitor's time zone, e.g. "2026-12-22". */
export const dayKey = (date: Date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, "0"))
    .join("-");

/**
 * Sites in the order they are recommended on a day (components/DailySite.tsx).
 * Each site is ranked by a hash of the day and its URL rather than shuffled by
 * position, so the pick stays the same when the live catalog replaces the
 * snapshot with a few sites added or removed. Sites that are not `ready` to be
 * recommended come after all others.
 */
export function dailySites(
  sites: readonly Site[],
  day: string,
  ready: (site: Site) => boolean = () => true,
): Site[] {
  const open = new Map<string, Site>();
  for (const site of sites)
    if (!site.disabled && !open.has(site.url)) open.set(site.url, site);
  return [...open.values()]
    .map((site) => ({
      site,
      late: ready(site) ? 0 : 1,
      rank: hashSeed(day + site.url),
    }))
    .sort((a, b) => a.late - b.late || a.rank - b.rank)
    .map(({ site }) => site);
}
