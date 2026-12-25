// The live catalog for the AI features: Supabase nav_tree() like the pages use
// it, kept for ten minutes, with the snapshot of the build as a fallback.
import snapshot from "../data/catalog.json";
import { keywordsOf } from "../data/keywords";
import { catalogSchema, type Category, type Site } from "../data/schema";
import { groupAnchor } from "../utils/groupAnchor";
import { createSearch } from "../utils/search";
import { edgeCache } from "./http";

export type CatalogEnv = {
  SUPABASE_URL?: string;
  SUPABASE_PUBLISHABLE_KEY?: string;
};

/** A site at its first place in the catalog. */
export type Entry = {
  site: Site;
  category: { id: string; title: string };
  group: { title: string; anchor: string };
};

export type Catalog = {
  categories: Category[];
  /** Each address once. */
  entries: Entry[];
  /** The search of the site, best match first. */
  search: (query: string) => Entry[];
};

const keep = 10 * 60;
const retry = 60;
const timeout = 3000;
const cacheKey = "https://catalog.invalid/v1";

export function buildCatalog(tree: Category[]): Catalog {
  // The hidden category "often" only repeats sites for the home page.
  const categories = tree
    .filter(({ id, listed }) => listed !== false && id !== "often")
    .map((category) => ({
      ...category,
      sub: category.sub.map((group, index) => ({
        ...group,
        slug: groupAnchor(category.id, group, index),
        item: group.item.filter((site) => !site.disabled),
      })),
    }));
  const byUrl = new Map<string, Entry>();
  for (const { id, title, sub } of categories)
    for (const group of sub)
      for (const site of group.item)
        if (!byUrl.has(site.url))
          byUrl.set(site.url, {
            site,
            category: { id, title },
            group: { title: group.title, anchor: group.slug },
          });
  const entries = [...byUrl.values()];
  const search = createSearch(
    entries.map(({ site }) => site),
    keywordsOf,
  );
  return {
    categories,
    entries,
    search: (query) => search(query).map(({ url }) => byUrl.get(url)),
  };
}

async function fetchTree(env: CatalogEnv): Promise<Category[] | null> {
  if (!env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY) return null;
  try {
    const cache = edgeCache();
    const hit = await cache.match(cacheKey);
    // Checked before it was stored.
    if (hit) return await hit.json();
    const response = await fetch(env.SUPABASE_URL + "/rest/v1/rpc/nav_tree", {
      method: "POST",
      headers: {
        apikey: env.SUPABASE_PUBLISHABLE_KEY,
        "Content-Type": "application/json",
      },
      body: "{}",
      signal: AbortSignal.timeout(timeout),
    });
    if (!response.ok) return null;
    const parsed = catalogSchema.safeParse(await response.json());
    if (!parsed.success || !parsed.data.length) return null;
    await cache.put(
      cacheKey,
      new Response(JSON.stringify(parsed.data), {
        headers: { "Cache-Control": "max-age=" + keep },
      }),
    );
    return parsed.data;
  } catch {
    return null;
  }
}

let kept: { until: number; catalog: Catalog } | undefined;

export async function loadCatalog(env: CatalogEnv): Promise<Catalog> {
  if (kept && Date.now() < kept.until) return kept.catalog;
  const tree = await fetchTree(env);
  kept = {
    until: Date.now() + (tree ? keep : retry) * 1000,
    // Without an answer the last catalog is newer than the snapshot.
    catalog: tree
      ? buildCatalog(tree)
      : (kept?.catalog ?? buildCatalog(snapshot)),
  };
  return kept.catalog;
}
