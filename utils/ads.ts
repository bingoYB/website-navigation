import { z } from "zod";
import { placementIds, placements, type PlacementId } from "../data/placements";

// Creative schema for data/ads.json, plus the pure selection logic used by
// components/AdSlot.tsx. Nothing here touches the DOM or the clock.

const text = z.string().trim().min(1);
const https = z.httpUrl().refine((value) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}, "只接受 https 网址，且不能包含凭据");
// Artwork: an https URL, or a file under public/ such as /sponsors/logo.png.
const image = z.union([https, z.string().regex(/^(?:\/[\w-][\w.-]*)+$/)]);
// A date (Beijing time, see instant) or an ISO 8601 date-time with offset.
const time = z.union([z.iso.date(), z.iso.datetime({ offset: true })]);

const base = {
  id: z.string().regex(/^[a-z0-9][a-z0-9-]*$/).max(64),
  slot: z.enum(placementIds),
  label: z.enum(["广告", "推广", "赞助"]),
  start: time.optional(),
  end: time.optional(),
  // Relative share among active creatives of a slot. 0 pauses a creative.
  weight: z.number().min(0).max(1000).optional(),
};
const link = { title: text, url: https };

export const creativeSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    ...base,
    ...link,
    kind: z.literal("card"),
    desc: text.optional(),
    image: image.optional(),
  }),
  z.strictObject({
    ...base,
    ...link,
    kind: z.literal("banner"),
    desc: text.optional(),
    image: image.optional(),
  }),
  // The picture is the ad, so it is required.
  z.strictObject({
    ...base,
    ...link,
    kind: z.literal("tile"),
    desc: text.optional(),
    image,
  }),
  z.strictObject({ ...base, ...link, kind: z.literal("text") }),
  // Reserved for third-party ad networks; see utils/adNetworks.ts.
  z.strictObject({
    ...base,
    kind: z.literal("network"),
    provider: z.string().regex(/^[a-z][a-z0-9-]*$/),
    client: text,
    unit: text,
  }),
]);
export type Creative = z.infer<typeof creativeSchema>;
export type CreativeInput = z.input<typeof creativeSchema>;
export type NetworkCreative = Extract<Creative, { kind: "network" }>;

const length = (value: string) => Array.from(value).length;

export const adsSchema = z.array(creativeSchema).superRefine((list, ctx) => {
  const ids = new Set<string>();
  list.forEach((creative, i) => {
    const issue = (message: string) =>
      ctx.addIssue({ code: "custom", path: [i], message });
    if (ids.has(creative.id)) issue("重复的 id：" + creative.id);
    ids.add(creative.id);
    const placement = placements[creative.slot];
    if (!placement.kinds.includes(creative.kind)) {
      issue(creative.slot + " 不接受 " + creative.kind + " 素材");
    }
    if (creative.kind !== "network") {
      if (length(creative.title) > placement.limits.title) {
        issue("title 超过 " + placement.limits.title + " 字");
      }
      const desc = "desc" in creative ? creative.desc : undefined;
      if (desc && length(desc) > placement.limits.desc) {
        issue("desc 超过 " + placement.limits.desc + " 字");
      }
    }
    if (
      creative.start &&
      creative.end &&
      instant(creative.start, "start") >= instant(creative.end, "end")
    ) {
      issue("start 必须早于 end");
    }
  });
});

/** Validates creative config, failing the build with a readable message. */
export function parseAds(input: unknown): Creative[] {
  const result = adsSchema.safeParse(input);
  if (!result.success) {
    throw new Error(
      "data/ads.json 配置无效：\n" + z.prettifyError(result.error),
    );
  }
  return result.data;
}

const day = 24 * 60 * 60 * 1000;
/**
 * Milliseconds for a start or end value. A bare date means Beijing time and
 * is inclusive: start at 00:00, end after 23:59:59 that day.
 */
export function instant(value: string, edge: "start" | "end") {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const midnight = Date.parse(value + "T00:00:00+08:00");
    return edge === "end" ? midnight + day : midnight;
  }
  return Date.parse(value);
}

const weightOf = (creative: Creative) => creative.weight ?? 1;

export function isActive(creative: Creative, now: number) {
  return (
    weightOf(creative) > 0 &&
    (!creative.start || now >= instant(creative.start, "start")) &&
    (!creative.end || now < instant(creative.end, "end"))
  );
}

/**
 * Picks up to the placement's maximum creatives for a slot: only active ones,
 * drawn by weight without repeats. Pass a seeded random to get stable picks.
 */
export function pickCreatives(
  creatives: readonly Creative[],
  {
    slot,
    now,
    random,
    accept = () => true,
  }: {
    slot: PlacementId;
    now: number;
    random: () => number;
    accept?: (creative: Creative) => boolean;
  },
): Creative[] {
  const pool = creatives.filter(
    (c) => c.slot === slot && accept(c) && isActive(c, now),
  );
  const picked: Creative[] = [];
  while (pool.length && picked.length < placements[slot].max) {
    let rest = random() * pool.reduce((sum, c) => sum + weightOf(c), 0);
    let index = 0;
    while (index < pool.length - 1 && (rest -= weightOf(pool[index])) >= 0) {
      index++;
    }
    picked.push(...pool.splice(index, 1));
  }
  return picked;
}

/**
 * How many creative boxes the exported HTML reserves for a slot: those active
 * at build time, or every unpaused one when the build time is unknown.
 */
export function reservedCount(
  creatives: readonly Creative[],
  slot: PlacementId,
  builtAt?: number,
) {
  const count = creatives.filter(
    (c) =>
      c.slot === slot &&
      (builtAt === undefined ? weightOf(c) > 0 : isActive(c, builtAt)),
  ).length;
  return Math.min(count, placements[slot].max);
}

/** Small deterministic PRNG (mulberry32), returns values in [0, 1). */
export function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** String hash (FNV-1a) to give each slot its own random stream. */
export function hashSeed(text: string) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  }
  return hash >>> 0;
}
