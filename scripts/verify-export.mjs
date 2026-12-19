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
  const entity = page.mainEntity;
  if (route.startsWith("tools/")) {
    assert.equal(entity["@type"], "WebApplication");
    assert.equal(entity.url, doc.querySelector(".guide > a").href);
    assert.equal(entity.description, page.description);
    assert.equal(doc.querySelector("#answer").textContent, page.description);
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
      if (!group.description) return;
      const section = doc.getElementById(groupAnchor(category, group, i));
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
for (const route of [
  "index",
  "nav/study",
  "nav/life",
  "nav/films",
  "nav/tools",
  "tools/doc2x",
  ...listed.map((category) => "nav/" + category.id),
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
  if (route === "admin") {
    // The admin console is private: keep it out of search engines.
    assert.match(source, /<meta name="robots" content="noindex, nofollow"/);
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
  for (const [, reference] of source.matchAll(
    /\b(?:src|href)=["']([^"']+)["']/g,
  )) {
    verifyReference(reference, filename);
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
assert.deepEqual(
  questions,
  answers,
  "Homepage questions must match all exported guides",
);
assert.equal(urls.size, 0, "Unknown sitemap entries " + [...urls]);
assert.equal(errors.length, 0, errors.join("\n"));
console.log(
  "Validated " +
    htmlFiles.length +
    " pages and " +
    references +
    " local references for " +
    (basePath || "/") +
    ".",
);
