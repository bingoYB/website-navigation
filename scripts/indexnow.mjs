// Tells the IndexNow search engines (Bing, Yandex and others) which pages of
// the live site changed since the last run. A page counts as changed when its
// text did; a new build alone does not.
//
//   node scripts/indexnow.mjs <state file>
//
// The state file keeps one hash per page. Without it every page is submitted.
import { createHash } from "node:crypto";
import fs from "node:fs";

const stateFile = process.argv[2];
if (!stateFile) throw new Error("Usage: node scripts/indexnow.mjs <state file>");
const { origin, host } = new URL(
  process.env.SITE_URL || "https://nav.imbingo.top",
);

// Published at the site root to prove that the request comes from its owner.
// The name and the content are the key; it is not a secret.
const key = fs
  .readdirSync(new URL("../public", import.meta.url))
  .find((name) => /^[0-9a-f]{32}\.txt$/.test(name))
  .slice(0, -4);

async function load(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error(url + " answered " + response.status);
  return response.text();
}
function hash(html) {
  const text = html
    .replace(/<script[^]*?<\/script>/g, "")
    .match(/<main[^]*<\/main>/)[0]
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ");
  return createHash("sha256").update(text).digest("hex").slice(0, 16);
}

const keyLocation = `${origin}/${key}.txt`;
if ((await load(keyLocation)).trim() !== key)
  throw new Error(keyLocation + " does not contain the key");
const sitemap = await load(origin + "/sitemap.xml");
const pages = Array.from(sitemap.matchAll(/<loc>([^<]+)/g), ([, url]) => url);
const current = Object.fromEntries(
  await Promise.all(pages.map(async (url) => [url, hash(await load(url))])),
);
const previous = fs.existsSync(stateFile)
  ? JSON.parse(fs.readFileSync(stateFile, "utf8"))
  : {};
// Removed pages are reported too, so that they leave the index.
const urlList = [...new Set([...pages, ...Object.keys(previous)])].filter(
  (url) => current[url] !== previous[url],
);

if (urlList.length) {
  const response = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host, key, keyLocation, urlList }),
    signal: AbortSignal.timeout(20000),
  });
  // 202: received, the key is checked later.
  if (![200, 202].includes(response.status))
    throw new Error("IndexNow answered " + response.status);
  console.log("IndexNow answered " + response.status);
}
fs.writeFileSync(stateFile, JSON.stringify(current));
console.log(
  `Submitted ${urlList.length} of ${pages.length} pages.\n` +
    urlList.join("\n"),
);
