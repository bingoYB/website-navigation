import { execFileSync } from "node:child_process";
import path from "node:path";
import catalog from "../../data/catalog.json";
import table from "../../data/keywords.json";
import { keywordsOf } from "../../data/keywords";
import type { Site } from "../../data/schema";
import { createSearch } from "../../utils/search";
import { urlKey } from "../../utils/submission";
import fixture from "../fixtures/search-questions.json";

// The catalog is synced to main by a bot, so nothing here may depend on one
// site being listed, enabled or described: a question whose sites are all gone
// is skipped, and a site without search words is not an error.
const sites: Site[] = catalog
  .filter((category) => !("listed" in category) || category.listed !== false)
  .flatMap((category) => category.sub.flatMap((group) => group.item as Site[]));
const active = new Set(
  sites.filter((site) => !site.disabled).map((site) => urlKey(site.url)),
);
const questions = fixture.questions
  .map(([question, keys]) => ({
    question,
    keys: keys.split(" ").filter((key) => active.has(key)),
  }))
  .filter(({ keys }) => keys.length);

const keysOf = (found: Site[]) => found.map((site) => urlKey(site.url));
function misses(search: (query: string) => Site[]) {
  return questions
    .filter(
      ({ question, keys }) =>
        !keysOf(search(question).slice(0, 5)).some((key) => keys.includes(key)),
    )
    .map(({ question }) => question);
}

describe("data/keywords.json", () => {
  const entries = Object.entries(table);

  test("is keyed by urlKey and sorted", () => {
    const keys = entries.map(([key]) => key);
    expect(keys.filter((key) => urlKey("https://" + key) !== key)).toEqual([]);
    expect(keys).toEqual([...keys].sort());
  });

  test("holds a few plain words per site", () => {
    const generic = ["好用", "网站", "在线", "工具", "免费", "软件"];
    for (const [key, value] of entries) {
      const words = value.split(" ");
      expect([key, words.filter((word) => !word.trim())]).toEqual([key, []]);
      expect([key, new Set(words).size]).toEqual([key, words.length]);
      expect([key, words.length <= 10]).toEqual([key, true]);
      expect([key, words.filter((w) => generic.includes(w))]).toEqual([key, []]);
      expect([key, value.length <= 50]).toEqual([key, true]);
    }
  });

  test("is looked up by address, and is empty for a site without words", () => {
    const [key, value] = entries[0];
    expect(keywordsOf(`https://www.${key}/`)).toBe(value);
    expect(keywordsOf("https://not-in-the-catalog.example/")).toBe("");
  });
});

test("npm run keywords:missing counts both sides", () => {
  const output = execFileSync(
    process.execPath,
    [path.join(__dirname, "../../scripts/keywords-missing.mjs")],
    { encoding: "utf8" },
  );
  const listed = new Set(
    catalog.flatMap(({ sub }) =>
      sub.flatMap(({ item }) => item.map(({ url }) => urlKey(url))),
    ),
  );
  const keys = new Set(Object.keys(table));
  const missing = [...listed].filter((key) => !keys.has(key)).length;
  const unused = [...keys].filter((key) => !listed.has(key)).length;
  expect(output.trim().split("\n").pop()).toBe(
    `缺少检索词 ${missing} 个，没有对应网站 ${unused} 个`,
  );
});

describe("everyday questions", () => {
  const search = createSearch(sites, keywordsOf);

  test("the fixture covers enough ground", () => {
    expect(questions.length).toBeGreaterThanOrEqual(80);
    expect(
      fixture.nothing.length + fixture.unchanged.length,
    ).toBeGreaterThanOrEqual(15);
  });

  test("find an acceptable site in the first five for at least 90 %", () => {
    const missed = misses(search);
    // Shown in full when the share drops.
    if (missed.length > questions.length * 0.1) expect(missed).toEqual([]);
  });

  test.each(fixture.nothing)("%s finds nothing", (query) => {
    expect(search(query).map((site) => site.name)).toEqual([]);
  });

  test.each(fixture.unchanged)("%s still starts with the plain matches", (query) => {
    // Written out from the search as it was before the search words.
    const normalize = (s: string) => s.normalize("NFKC").toLowerCase().trim();
    const key = normalize(query);
    const rank = (site: Site) => {
      const name = normalize(site.name);
      return name === key ? 0 : name.includes(key) ? 1 : 2;
    };
    const unique = new Map(
      sites.filter((site) => !site.disabled).map((site) => [site.url, site]),
    );
    const before = Array.from(unique.values())
      .filter((site) => {
        const text = normalize(
          [site.name, site.url, site.desc, site.tag].join(" "),
        );
        return key.split(/\s+/).every((word) => text.includes(word));
      })
      .sort((a, b) => rank(a) - rank(b));
    expect(before.length).toBeGreaterThan(0);
    expect(keysOf(search(query)).slice(0, before.length)).toEqual(keysOf(before));
  });
});

describe("without Intl.Segmenter", () => {
  const { Segmenter } = Intl;
  afterEach(() => {
    Reflect.set(Intl, "Segmenter", Segmenter);
  });

  test("character pairs still answer most questions", () => {
    Reflect.deleteProperty(Intl, "Segmenter");
    expect(Intl.Segmenter).toBeUndefined();
    const search = createSearch(sites, keywordsOf);
    const missed = misses(search);
    if (missed.length > questions.length * 0.2) expect(missed).toEqual([]);
    expect(search("帮我推荐一个好用的网站")).toEqual([]);
    expect(search("asdfghjkl")).toEqual([]);
  });
});
