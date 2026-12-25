import { JSDOM } from "jsdom";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(process.argv[2] || "docs");
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
const origin = "https://export.local";
const errors = [];
const stylesheets = new Set();
let references = 0;

function filesIn(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const filename = path.join(directory, entry.name);
    return entry.isDirectory() ? filesIn(filename) : [filename];
  });
}

function verifyReference(reference, filename) {
  if (!reference || /^(?:#|[a-z][a-z\d+.-]*:|\/\/)/i.test(reference)) return;
  const relativeFile = path.relative(root, filename).split(path.sep).join("/");
  const url = new URL(
    reference.replace(/&amp;/g, "&"),
    origin + basePath + "/" + relativeFile,
  );
  if (url.origin !== origin) return;
  if (
    basePath &&
    url.pathname !== basePath &&
    !url.pathname.startsWith(basePath + "/")
  ) {
    errors.push(relativeFile + ": missing base path in " + reference);
    return;
  }
  const localPath = decodeURIComponent(url.pathname.slice(basePath.length));
  const target = path.resolve(root, "." + (localPath || "/"));
  if (target !== root && !target.startsWith(root + path.sep)) {
    errors.push(
      relativeFile + ": resource escapes export directory: " + reference,
    );
    return;
  }
  const candidates = [
    target,
    target + ".html",
    path.join(target, "index.html"),
  ];
  const existing = candidates.find(
    (candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile(),
  );
  if (!existing) {
    errors.push(relativeFile + ": missing " + reference);
  } else if (existing.endsWith(".css")) {
    stylesheets.add(existing);
  }
  references++;
}

assert.ok(
  fs.existsSync(path.join(root, "index.html")),
  "Missing exported homepage",
);
assert.ok(
  fs.existsSync(path.join(root, "404.html")),
  "Missing exported 404 page",
);
const files = filesIn(root);
const htmlFiles = files.filter((filename) => filename.endsWith(".html"));
const canonicalOrigin = new URL(
  process.env.SITE_URL || "https://nav.imbingo.top",
).origin;
const sitemap = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");
const robots = fs.readFileSync(path.join(root, "robots.txt"), "utf8");
assert.ok(robots.includes("Sitemap: " + canonicalOrigin + "/sitemap.xml"));
const urls = new Set(
  Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), (match) => match[1]),
);
assert.match(robots, /User-agent: \*\s+Allow: \/\s/i);
// The snapshot the pages were built from (old catalogs have no group slugs).
const catalog = JSON.parse(
  fs.readFileSync(new URL("../data/catalog.json", import.meta.url), "utf8"),
);
const listed = catalog.filter((category) => category.listed !== false);
const groupAnchor = (category, group, index) =>
  group.slug || category.id + "-" + index;
const questions = new Map();
const answers = new Map();
// Topics and articles: index pages must list every exported detail page.
const contentIndex = { topics: new Set(), articles: new Set() };
const contentPages = { topics: new Set(), articles: new Set() };
const textOf = (node) => node.textContent.replace(/\s+/g, " ").trim();
function localHref(url) {
  const { pathname } = new URL(url);
  return basePath && pathname === "/" ? basePath : basePath + pathname;
}
function verifyCrumbs(doc, page, route) {
  const nav = doc.querySelector('nav[aria-label="面包屑"]');
  assert.ok(nav, "Missing breadcrumb " + route);
  const crumbs = page.breadcrumb.itemListElement;
  const links = nav.querySelectorAll("a");
  assert.equal(links.length, crumbs.length - 1, route);
  links.forEach((link, i) => {
    assert.equal(link.textContent.trim(), crumbs[i].name, route);
    assert.equal(link.getAttribute("href"), localHref(crumbs[i].item), route);
  });
  assert.equal(
    nav.querySelector('[aria-current="page"]')?.textContent.trim(),
    crumbs.at(-1).name,
    route,
  );
}
function verifyFaq(doc, page, route) {
  const parts = (page.hasPart ?? []).filter((p) => p["@type"] === "FAQPage");
  const items = doc.querySelectorAll(".content-faq dl > div");
  assert.ok(parts.length <= 1, route);
  const questions = parts[0]?.mainEntity ?? [];
  assert.equal(questions.length, items.length, "FAQ mismatch " + route);
  questions.forEach((question, i) => {
    assert.equal(question["@type"], "Question");
    assert.equal(question.name, items[i].querySelector("dt").textContent);
    assert.equal(
      question.acceptedAnswer.text,
      items[i].querySelector("dd").textContent,
    );
  });
}
function verifyDates(doc, data, keys, route) {
  for (const key of keys) {
    assert.match(data[key] ?? "", /^\d{4}-\d{2}-\d{2}$/, key + " " + route);
    assert.ok(
      doc.querySelector('main time[datetime="' + data[key] + '"]'),
      "Missing visible " + key + " " + route,
    );
  }
}
function verifyContent(doc, page, canonical, route) {
  const [kind, slug] = route.split("/");
  const entity = page.mainEntity;
  if (!slug) {
    assert.equal(page["@type"], "CollectionPage", route);
    assert.equal(entity["@type"], "ItemList", route);
    const links = doc.querySelectorAll(".content-list a");
    assert.equal(entity.itemListElement.length, links.length, route);
    links.forEach((link, i) => {
      const entry = entity.itemListElement[i];
      assert.equal(entry.position, i + 1);
      assert.equal(link.getAttribute("href"), localHref(entry.url), route);
      assert.equal(link.querySelector("strong").textContent, entry.name);
      contentIndex[kind].add(entry.url);
    });
    return;
  }
  contentPages[kind].add(canonical);
  verifyFaq(doc, page, route);
  for (const link of doc.querySelectorAll('main a[href^="http"]')) {
    assert.ok(link.hasAttribute("data-outbound"), "Outbound mark " + route);
    assert.equal(link.getAttribute("target"), "_blank", route);
    assert.match(link.getAttribute("rel"), /noopener/, route);
  }
  if (kind === "topics") {
    assert.equal(page["@type"], "CollectionPage", route);
    assert.equal(entity["@type"], "ItemList", route);
    const links = doc.querySelectorAll(".topic-site h3 a");
    const verdict = doc.querySelectorAll(".content-verdict li");
    assert.ok(links.length >= 3, "Topic needs three sites " + route);
    assert.equal(entity.itemListElement.length, links.length, route);
    assert.equal(entity.numberOfItems, links.length, route);
    assert.equal(verdict.length, links.length, route);
    links.forEach((link, i) => {
      const entry = entity.itemListElement[i];
      assert.equal(entry.position, i + 1);
      assert.equal(entry.name, link.textContent.trim(), route);
      assert.equal(entry.url, link.getAttribute("href"), route);
      assert.ok(textOf(verdict[i]).startsWith(entry.name), route);
    });
    verifyDates(doc, page, ["dateModified"], route);
    return;
  }
  assert.equal(page["@type"], "WebPage", route);
  assert.equal(entity["@type"], "Article", route);
  assert.equal(entity.headline, page.name, route);
  assert.equal(entity.description, page.description, route);
  assert.equal(entity.mainEntityOfPage["@id"], page["@id"], route);
  assert.equal(
    entity.image,
    doc.querySelector('meta[property="og:image"]').content,
    route,
  );
  assert.equal(entity.publisher.url, canonicalOrigin + "/", route);
  assert.ok(textOf(doc.querySelector("main")).includes(entity.publisher.name));
  verifyDates(doc, entity, ["datePublished", "dateModified"], route);
  assert.equal(page.dateModified, entity.dateModified, route);
  const site = doc.querySelector(".article-site");
  assert.ok(textOf(site).includes(entity.about.name), route);
  const visit = site.querySelector("a[data-outbound]");
  assert.equal(visit?.getAttribute("href"), entity.about.url, route);
  const sources = doc.querySelectorAll(".content-sources a");
  assert.ok(entity.citation.length >= 1, "Article needs sources " + route);
  assert.equal(entity.citation.length, sources.length, route);
  entity.citation.forEach((citation, i) => {
    assert.match(citation.url, /^https:\/\//, route);
    assert.equal(sources[i].getAttribute("href"), citation.url, route);
    assert.equal(sources[i].textContent.trim(), citation.name, route);
  });
  const tags = [...doc.querySelectorAll(".article-tags li")].map(textOf);
  assert.deepEqual(entity.keywords ?? [], tags, route);
}
function verifyPage(source, canonical, route) {
  const doc = new JSDOM(source).window.document;
  const nodes = doc.querySelectorAll('script[type="application/ld+json"]');
  assert.equal(nodes.length, 1, route);
  const page = JSON.parse(nodes[0].textContent);
  assert.equal(page.url, canonical);
  assert.equal(page.isPartOf.url, canonicalOrigin + "/");
  assert.equal(page.name, doc.querySelector("h1").textContent.trim());
  assert.equal(
    page.description,
    doc.querySelector('meta[name="description"]').content,
  );
  assert.ok(
    doc.querySelector("main").textContent.includes(page.description),
    route,
  );
  for (const tag of doc.querySelectorAll('meta[name="robots"]')) {
    assert.doesNotMatch(tag.content, /noindex|nosnippet|none/i);
  }
  if (route !== "index") {
    const crumbs = page.breadcrumb.itemListElement;
    assert.equal(crumbs[0].item, canonicalOrigin + "/");
    assert.equal(crumbs.at(-1).item, canonical);
    crumbs.forEach((crumb, i) => assert.equal(crumb.position, i + 1));
  }
  if (/^(topics|articles)(\/|$)/.test(route)) {
    verifyCrumbs(doc, page, route);
    verifyContent(doc, page, canonical, route);
    return;
  }
  if (route === "about") {
    verifyCrumbs(doc, page, route);
    assert.equal(page["@type"], "AboutPage");
    // The footer of every page and the table of contents link to sections.
    const anchors = doc.querySelectorAll(
      'footer a[href*="/about#"], .toc a[href^="#"]',
    );
    assert.ok(anchors.length, "No section links on /about");
    for (const link of anchors) {
      const id = link.getAttribute("href").split("#")[1];
      assert.ok(doc.getElementById(id), "Missing /about#" + id);
    }
    return;
  }
  const entity = page.mainEntity;
  if (route === "start" || route === "ai") {
    verifyCrumbs(doc, page, route);
    for (const link of doc.querySelectorAll('.toc a[href^="#"]')) {
      const id = link.getAttribute("href").slice(1);
      assert.ok(doc.getElementById(id), "Missing /" + route + "#" + id);
    }
    if (route === "ai") {
      // The address to copy, and the same one in what people paste.
      const address = canonicalOrigin + "/mcp";
      assert.equal(textOf(doc.querySelector(".copy-box code")), address);
      for (const code of doc.querySelectorAll("pre code"))
        assert.ok(code.textContent.includes(address), "Wrong address " + route);
    }
    assert.equal(entity["@type"], "HowTo");
    const sections = doc.querySelectorAll(".content-body section");
    assert.equal(entity.step.length, sections.length, route);
    sections.forEach((section, i) => {
      const guide = entity.step[i];
      const heading = section.querySelector("h2");
      assert.equal(guide.name, heading.textContent, route);
      assert.equal(guide.url, canonical + "#" + heading.id, route);
      assert.deepEqual(
        guide.itemListElement.map(({ text }) => text),
        Array.from(section.querySelectorAll(".steps li"), textOf),
        route,
      );
      const source = section.querySelector(".start-source a");
      assert.equal(source.getAttribute("href"), page.citation[i], route);
    });
    return;
  }
  if (route === "ask") {
    verifyCrumbs(doc, page, route);
    verifyFaq(doc, page, route);
    assert.equal(entity["@type"], "ItemList");
    const slips = doc.querySelectorAll(".racks li a");
    assert.equal(entity.itemListElement.length, slips.length, route);
    entity.itemListElement.forEach(({ position, url, item }, i) => {
      assert.equal(position, i + 1, route);
      assert.equal(url, canonical + "#" + position, route);
      const slip = doc.querySelector(`.racks a[href="#${position}"]`);
      assert.equal(slip?.title, item.text + item.citation, route);
    });
    return;
  }
  if (route === "promote") {
    verifyCrumbs(doc, page, route);
    verifyFaq(doc, page, route);
    assert.equal(entity["@type"], "OfferCatalog");
    const places = doc.querySelectorAll(".offers > li");
    assert.equal(entity.itemListElement.length, places.length, route);
    places.forEach((place, i) => {
      const { name, price } = entity.itemListElement[i];
      assert.equal(name, place.querySelector("h3").textContent, route);
      assert.ok(price > 0, "Missing price of " + name);
      assert.equal("¥" + price, place.querySelector(".price b").textContent);
    });
    return;
  }
  if (route.startsWith("tools/")) {
    assert.equal(entity["@type"], "WebApplication");
    assert.equal(entity.url, doc.querySelector(".guide > a").href);
    assert.equal(entity.description, page.description);
    assert.ok(textOf(doc.querySelector(".identity")).endsWith(entity.name));
    assert.equal(doc.querySelector("#answer").textContent, page.description);
    verifyCrumbs(doc, page, route);
    verifyDates(doc, page, ["dateModified"], route);
    assert.equal(page.citation, doc.querySelector(".source a").href);
    assert.match(page.citation, /^https:\/\//);
    answers.set(canonical, doc.querySelector("#question").textContent);
    return;
  }
  assert.equal(entity["@type"], "ItemList");
  const home = route === "index";
  const links = doc.querySelectorAll(home ? ".tasks a" : ".subnav a");
  assert.equal(entity.itemListElement.length, links.length, route);
  links.forEach((link, i) => {
    const entry = entity.itemListElement[i];
    assert.equal(entry.position, i + 1);
    const href = link.getAttribute("href");
    if (home) {
      assert.equal(href, basePath + new URL(entry.url).pathname);
      assert.ok(link.textContent.startsWith(entry.name));
      questions.set(entry.url, entry.name);
    } else {
      assert.equal(entry.url, canonical + href);
      assert.equal(entry.name, link.textContent);
      assert.ok(
        doc
          .getElementById(href.slice(1))
          ?.querySelector("h2")
          .textContent.startsWith(entry.name),
      );
      assert.equal(
        doc.querySelectorAll('[id="' + href.slice(1) + '"]').length,
        1,
        route + ": duplicate id " + href,
      );
    }
  });
  if (!home) {
    // Anchors are group slugs, or list positions for catalogs without slugs.
    const category = listed.find((item) => "nav/" + item.id === route);
    assert.ok(category, "Unknown category page " + route);
    assert.deepEqual(
      Array.from(links, (link) => link.getAttribute("href")),
      category.sub.map((group, i) => "#" + groupAnchor(category, group, i)),
      route + ": group anchors",
    );
    category.sub.forEach((group, i) => {
      const section = doc.getElementById(groupAnchor(category, group, i));
      // The structured data names the same sites, in the same order.
      const { item } = entity.itemListElement[i];
      const cards = section.querySelectorAll("a[data-outbound][href]");
      assert.equal(item.numberOfItems, cards.length, route + group.title);
      assert.deepEqual(
        item.itemListElement.map(({ name, url }) => [name, url]),
        Array.from(cards, (card) => [
          card.dataset.outbound,
          card.getAttribute("href"),
        ]),
        route + ": sites of " + group.title,
      );
      if (!group.description) return;
      assert.ok(
        Array.from(section.querySelectorAll("p")).some(
          (p) => p.textContent === group.description,
        ),
        route + ": missing description of " + group.title,
      );
    });
  }
}
const titles = new Set();
// Paid promotion (data/promotion.ts): the sitemap lists its page once it is open.
const promotionOpen = urls.has(canonicalOrigin + "/promote");
for (const route of [
  "index",
  "nav/study",
  "nav/life",
  "nav/films",
  "nav/tools",
  ...listed.map((category) => "nav/" + category.id),
  "topics",
  "articles",
  "ask",
  "start",
  "ai",
  "about",
  "promote",
]) {
  assert.ok(
    fs.existsSync(path.join(root, route + ".html")),
    "Missing " + route,
  );
}
for (const filename of htmlFiles) {
  const source = fs.readFileSync(filename, "utf8");
  const route = path
    .relative(root, filename)
    .split(path.sep)
    .join("/")
    .replace(/\.html$/, "");
  if (["admin", "me"].includes(route)) {
    // Private pages (admin console, personal favorites): keep them out of search engines.
    assert.match(source, /<meta name="robots" content="noindex, nofollow"/);
  } else if (
    /^(topics|articles|tools)\/_none$/.test(route) ||
    (route === "promote" && !promotionOpen)
  ) {
    // Placeholder for an empty collection (staticParams in data/content.ts), or
    // the closed promotion page: a 404 page. Guides drop out when their site
    // leaves the catalog.
    assert.match(source, /<meta name="robots" content="noindex/);
  } else if (!["404", "_not-found"].includes(route)) {
    const canonical = canonicalOrigin + "/" + (route === "index" ? "" : route);
    assert.ok(
      source.includes('rel="canonical" href="' + canonical + '"'),
      "Invalid canonical " + route,
    );
    assert.ok(urls.delete(canonical), "Missing sitemap entry " + route);
    const title = source.match(/<title>([^<]+)<\/title>/)?.[1];
    assert.ok(
      title && !titles.has(title),
      "Missing or duplicate title " + route,
    );
    titles.add(title);
    verifyPage(source, canonical, route);
    assert.match(source, /<meta name="description" content="[^"]+"/);
    assert.equal(
      source.match(/<h1[ >]/g)?.length,
      1,
      "Expected one heading " + route,
    );
  }
  // Next.js adds <link rel="preconnect" href="/"> to pages with self-hosted
  // fonts. It names an origin, not a file, so the base path does not apply.
  const markup = source.replace(/<link rel="preconnect"[^>]*>/g, "");
  for (const [, reference] of markup.matchAll(
    /\b(?:src|href)=["']([^"']+)["']/g,
  )) {
    verifyReference(reference, filename);
    assert.ok(
      promotionOpen || reference !== basePath + "/promote",
      "Link to the closed promotion page on " + route,
    );
  }
  for (const [, reference] of source.matchAll(
    /<meta property="og:image" content="([^"]+)"/g,
  )) {
    verifyReference(reference, filename);
  }
  for (const [, reference] of source.matchAll(
    /url\(\s*["']?([^"'()]+?)["']?\s*\)/g,
  )) {
    verifyReference(reference.trim(), filename);
  }
}
for (const filename of stylesheets) {
  const source = fs.readFileSync(filename, "utf8");
  for (const [, reference] of source.matchAll(
    /url\(\s*["']?([^"'()]+?)["']?\s*\)/g,
  )) {
    verifyReference(reference.trim(), filename);
  }
}
const manifestFile = path.join(root, "manifest.webmanifest");
const manifest = JSON.parse(fs.readFileSync(manifestFile, "utf8"));
for (const { src } of manifest.icons) verifyReference(src, manifestFile);
// Ad slots leave no trace until data/ads.json has creatives, and the demo
// creatives (NEXT_PUBLIC_ADS_DEMO=1) never ship in a normal build.
const ads = JSON.parse(
  fs.readFileSync(new URL("../data/ads.json", import.meta.url), "utf8"),
);
const adsDemo = process.env.NEXT_PUBLIC_ADS_DEMO === "1";
for (const filename of files.filter((f) => /\.(?:html|txt|js)$/.test(f))) {
  const source = fs.readFileSync(filename, "utf8");
  const relativeFile = path.relative(root, filename);
  if (!ads.length && !adsDemo && !filename.endsWith(".js")) {
    assert.doesNotMatch(source, /data-ad-slot/, "Ad slot in " + relativeFile);
  }
  if (!adsDemo) {
    assert.ok(!source.includes("ads-demo="), "Demo ads in " + relativeFile);
  }
}
// Site icons: SiteIcon renders an <img> for every host in data/icons.json, so
// the list and the exported files must match one to one.
const iconHosts = JSON.parse(
  fs.readFileSync(new URL("../data/icons.json", import.meta.url), "utf8"),
);
const iconDir = path.join(root, "icons");
const iconFiles = fs.existsSync(iconDir) ? fs.readdirSync(iconDir) : [];
const listedIcons = new Set(iconHosts.map((host) => host + ".webp"));
const unlisted = iconFiles.filter((name) => !listedIcons.has(name));
const missingIcons = [...listedIcons].filter(
  (name) => !iconFiles.includes(name),
);
assert.equal(
  listedIcons.size,
  iconHosts.length,
  "Duplicate hosts in data/icons.json",
);
assert.deepEqual(unlisted, [], "Icons not listed in data/icons.json");
assert.deepEqual(
  missingIcons,
  [],
  "Icons listed in data/icons.json but not exported",
);
assert.deepEqual(
  questions,
  answers,
  "Homepage questions must match all exported guides",
);
for (const kind of ["topics", "articles"]) {
  assert.deepEqual(
    contentIndex[kind],
    contentPages[kind],
    "The " + kind + " index must list every exported page",
  );
}
assert.equal(urls.size, 0, "Unknown sitemap entries " + [...urls]);
assert.equal(errors.length, 0, errors.join("\n"));
console.log(
  "Validated " +
    htmlFiles.length +
    " pages, " +
    references +
    " local references and " +
    iconHosts.length +
    " site icons for " +
    (basePath || "/") +
    ".",
);
