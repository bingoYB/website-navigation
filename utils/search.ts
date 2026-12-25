import type { Site } from "../data/schema";

const normalize = (s: string) => s.normalize("NFKC").toLowerCase().trim();

/** keywordsOf: extra words per site address, see data/keywords.ts. */
export function createSearch(
  sites: Site[],
  keywordsOf: (url: string) => string = () => "",
) {
  const unique = new Map(
    sites.filter((site) => !site.disabled).map((site) => [site.url, site]),
  );
  const index = Array.from(unique.values(), (site) => ({
    site,
    name: normalize(site.name),
    text: normalize(
      [site.name, site.url, site.desc, site.tag, keywordsOf(site.url)].join(
        " ",
      ),
    ),
  }));
  return (query: string) => {
    const key = normalize(query);
    if (!key) return [];
    const words = key.split(/\s+/);
    const rank = (name: string) =>
      name === key ? 0 : name.includes(key) ? 1 : 2;
    return index
      .filter((row) => words.every((word) => row.text.includes(word)))
      .sort((a, b) => rank(a.name) - rank(b.name))
      .map((row) => row.site);
  };
}
