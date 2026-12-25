// Lists catalog sites without search words, and words whose site is gone.
// Only informs, and always exits with 0: a site without words is still found by
// its name and description.
import { readFileSync } from "node:fs";

const read = (path) =>
  JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));

// Same as urlKey in utils/submission.ts: tests/units/keywords.test.ts compares.
function urlKey(value) {
  const url = new URL(value);
  const path = url.pathname.replace(/\/+$/, "");
  return (url.hostname.replace(/^www\./, "") + path + url.search).toLowerCase();
}

const keywords = read("../data/keywords.json");
const sites = new Map();
for (const category of read("../data/catalog.json"))
  for (const group of category.sub)
    for (const site of group.item) sites.set(urlKey(site.url), site.name);

const missing = [...sites].filter(([key]) => !keywords[key]);
const unused = Object.keys(keywords).filter((key) => !sites.has(key));
for (const [key, name] of missing) console.log("缺少检索词", key, name);
for (const key of unused) console.log("没有对应网站", key);
console.log(`缺少检索词 ${missing.length} 个，没有对应网站 ${unused.length} 个`);
