// Pure helpers for private favorites. Shared by the favorites provider, the
// home dashboard, the /me page and global search. No browser-only APIs here.
import { z } from "zod";
import { siteSchema, type Category, type Site } from "../data/schema";
import { urlKey } from "./submission";

export const favoriteLimits = { url: 2048, name: 100, desc: 300 };

/** Same rule as catalog URLs (data/schema.ts), without throwing on unparsable input. */
export function isWebUrl(value: string): boolean {
  try {
    new URL(value);
  } catch {
    return false;
  }
  return siteSchema.shape.url.safeParse(value).success;
}

// Stored entries (localStorage and Supabase rows). Kept lenient so lists saved
// by older versions still load: `desc` may be empty for custom entries and
// `category` is optional.
export const favoriteSchema = z.object({
  url: z.string().refine(isWebUrl),
  name: z.string().trim().min(1),
  desc: z.string().trim().default(""),
  icon: z.string().optional(),
  tag: z.string().optional(),
  disabled: z.boolean().optional(),
  // Top-level catalog category id. `null` means "no group" was chosen.
  category: z.string().nullable().optional(),
});
export type Favorite = z.infer<typeof favoriteSchema>;

/** Drops invalid or duplicate entries one by one instead of rejecting the whole list. */
export function parseFavorites(value: unknown): Favorite[] {
  if (!Array.isArray(value)) throw new Error("favorites must be an array");
  const seen = new Set<string>();
  return value.flatMap((entry) => {
    const parsed = favoriteSchema.safeParse(entry);
    if (!parsed.success) return [];
    const key = urlKey(parsed.data.url);
    if (seen.has(key)) return [];
    seen.add(key);
    return [parsed.data];
  });
}

// Former default favorites that are no longer in the catalog. Every visitor used
// to get a stored copy of the defaults, so taking a site out of the hidden
// "often" category left it behind as a private entry. Add the old url, name and
// desc here when retiring a default.
const retiredDefaults: Pick<Favorite, "url" | "name" | "desc">[] = [
  {
    url: "https://www.dmxq.fun/",
    name: "大米星球",
    desc: "大米星球-最新Netflix新剧_韩国电影免费在线观看",
  },
];

const sameEntry = (
  a: Pick<Favorite, "url" | "name" | "desc">,
  b: Pick<Favorite, "url" | "name" | "desc">,
) => a.url === b.url && a.name === b.name && a.desc === b.desc;

/** Drops retired defaults. Entries the user added or edited differ in name or desc and stay. */
export const dropRetired = (list: Favorite[]) =>
  list.filter((item) => !retiredDefaults.some((old) => sameEntry(item, old)));

/** Whether a stored list is just the default one, never changed by the user. */
export const isDefaultList = (list: Favorite[], defaults: Site[]) =>
  list.length === defaults.length &&
  list.every(
    (item, i) => item.category === undefined && sameEntry(item, defaults[i]),
  );

export const hostname = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

export type CatalogIndex = Map<string, Site>;

/** Catalog sites by normalized URL, hidden categories (such as "often") included. */
export function catalogIndex(sites: Site[]): CatalogIndex {
  const index: CatalogIndex = new Map();
  for (const site of sites) {
    const key = urlKey(site.url);
    if (!index.has(key)) index.set(key, site);
  }
  return index;
}

/** A favorite is "custom" (private, user-entered) when its URL is not in the public catalog. */
export const isCustom = (item: { url: string }, index: CatalogIndex) =>
  !index.has(urlKey(item.url));

/**
 * Categories a favorite can be grouped under: the listed top-level ones.
 * Hidden categories such as "often" are excluded.
 */
export const topCategories = (tree: Category[]) =>
  tree.filter((category) => category.listed !== false);

/** First listed category whose groups contain the URL. */
export function categoryOf(url: string, tree: Category[]): string | undefined {
  const key = urlKey(url);
  return topCategories(tree).find((category) =>
    category.sub.some((group) =>
      group.item.some((site) => urlKey(site.url) === key),
    ),
  )?.id;
}

/**
 * Gives entries that are new in `next` (not in `previous`) and have no
 * category yet the one derived from the catalog. Existing entries and an
 * explicit `null` ("no group") are left untouched.
 */
export function deriveCategories(
  next: Favorite[],
  previous: Favorite[],
  derive: (url: string) => string | undefined,
): Favorite[] {
  const known = new Set(previous.map((item) => urlKey(item.url)));
  return next.map((item) => {
    if (item.category !== undefined || known.has(urlKey(item.url))) return item;
    const category = derive(item.url);
    return category ? { ...item, category } : item;
  });
}

export type FavoriteInput = {
  url: string;
  name: string;
  desc: string;
  category: string;
};

const oneLine = (value: string) =>
  value
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Accepts "example.com/path" by assuming https. Returns null for anything that is not a plain web URL. */
export function normalizeUrl(input: string): string | null {
  const raw = oneLine(input);
  if (!raw) return null;
  const candidate = raw.includes("://") ? raw : "https://" + raw;
  if (!isWebUrl(candidate)) return null;
  const href = new URL(candidate).href;
  return href.length <= favoriteLimits.url ? href : null;
}

/** Validates the add/edit form. Same URL rules as the catalog (data/schema.ts). */
export function parseFavoriteInput(
  input: FavoriteInput,
): { ok: true; value: Favorite } | { ok: false; error: string } {
  const raw = oneLine(input.url);
  if (!raw) return { ok: false, error: "请填写网址" };
  const url = normalizeUrl(raw);
  if (!url) {
    try {
      const parsed = new URL(raw.includes("://") ? raw : "https://" + raw);
      if (parsed.username || parsed.password)
        return { ok: false, error: "网址不能包含账号密码" };
    } catch {}
    return {
      ok: false,
      error: "请填写有效的网址，以 http:// 或 https:// 开头",
    };
  }
  const name = oneLine(input.name) || hostname(url);
  if (name.length > favoriteLimits.name)
    return { ok: false, error: `名称不超过 ${favoriteLimits.name} 个字` };
  const desc = oneLine(input.desc);
  if (desc.length > favoriteLimits.desc)
    return { ok: false, error: `简介不超过 ${favoriteLimits.desc} 个字` };
  return {
    ok: true,
    value: { url, name, desc, category: input.category || null },
  };
}

/**
 * Adds `entry` (or replaces the entry at `original` when editing), keeping URLs
 * unique by their normalized form. URLs that are in the catalog take the
 * catalog's name, description and icon, so they count as catalog entries.
 */
export function upsertFavorite(
  list: Favorite[],
  entry: Favorite,
  index: CatalogIndex,
  original?: string,
): { ok: true; list: Favorite[]; item: Favorite } | { ok: false; error: string } {
  const key = urlKey(entry.url);
  const listed = index.get(key);
  const item: Favorite = listed
    ? {
        url: listed.url,
        name: listed.name,
        desc: listed.desc,
        ...(listed.icon ? { icon: listed.icon } : {}),
        ...(listed.tag ? { tag: listed.tag } : {}),
        ...(entry.category !== undefined ? { category: entry.category } : {}),
      }
    : entry;
  const at = original === undefined ? -1 : list.findIndex((f) => f.url === original);
  const clash = list.findIndex((f, i) => i !== at && urlKey(f.url) === key);
  if (clash !== -1)
    return { ok: false, error: `「${list[clash].name}」已在收藏中` };
  if (original !== undefined && at === -1)
    return { ok: false, error: "这个收藏已被移除，请刷新后重试" };
  const next = list.slice();
  if (at === -1) next.push(item);
  else next[at] = item;
  return { ok: true, list: next, item };
}

/** Swaps two entries in place of each other; every other entry keeps its position. */
export function swapFavorites(list: Favorite[], a: string, b: string): Favorite[] {
  const i = list.findIndex((f) => f.url === a);
  const j = list.findIndex((f) => f.url === b);
  if (i === -1 || j === -1 || i === j) return list;
  const next = list.slice();
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

export type FavoriteFilter = "all" | "catalog" | "custom";

export function countFavorites(list: Favorite[], index: CatalogIndex) {
  const custom = list.filter((item) => isCustom(item, index)).length;
  return { all: list.length, catalog: list.length - custom, custom };
}

export function matchesFilter(
  item: Favorite,
  filter: FavoriteFilter,
  index: CatalogIndex,
) {
  if (filter === "all") return true;
  return isCustom(item, index) === (filter === "custom");
}

export type FavoriteGroup = {
  id: string | null;
  title: string;
  items: Favorite[];
};

/**
 * Groups entries under the given categories in their order, keeping list order
 * inside each group. Missing or unknown categories go to "未分类", which is last.
 * Empty groups are omitted.
 */
export function groupFavorites(
  list: Favorite[],
  categories: { id: string; title: string }[],
): FavoriteGroup[] {
  const groups: FavoriteGroup[] = categories.map(({ id, title }) => ({
    id,
    title,
    items: [],
  }));
  const byId = new Map(groups.map((group) => [group.id, group]));
  const other: FavoriteGroup = { id: null, title: "未分类", items: [] };
  for (const item of list) {
    (byId.get(item.category ?? "") ?? other).items.push(item);
  }
  return [...groups, other].filter((group) => group.items.length);
}

/** Card text for entries saved without a description. */
export const withSummary = (item: Favorite): Favorite =>
  item.desc ? item : { ...item, desc: hostname(item.url) };
