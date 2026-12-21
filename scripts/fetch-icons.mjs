// Fetch each catalog site's icon and store it as a self-hosted 96×96 WebP.
//
// Usage: node scripts/fetch-icons.mjs [--all] [--host <key>] [--concurrency <n>]
//   (default)          hosts without a file that were not tried in the last 7 days,
//                      and hosts whose catalog `icon` changed since it was recorded
//   --all              every host in the catalog
//   --host <key>       one host, e.g. github.com (lower case, no "www."), always
//                      refetched; repeat the flag for several hosts
//   --concurrency <n>  hosts handled at once (default 8)
//
// Reads data/catalog.json. Writes:
//   public/icons/<host>.webp   one icon per host, re-encoded by us (never the fetched bytes)
//   data/icons.json            sorted host keys that have a file; SiteIcon imports it
//   data/icon-sources.json     per host: what was chosen (source, kind, format, size,
//                              date) or why it missed (miss, date), plus the catalog
//                              `icon` value seen then (catalogIcon, omitted when empty)
//
// Candidates per host, in order (scripts/icon-lib.cjs ranks them): the catalog `icon`
// value; icons the listed page declares (apple-touch-icon, rel=icon with sizes,
// manifest icons, rel=icon without sizes); /apple-touch-icon.png and /favicon.ico at
// the origin. The first that decodes at 48px or more (shorter side) wins, else the
// largest at 32px or more. Only when none qualifies is the public favicon service
// asked; its generic placeholder is rejected. Below 32px the host is a recorded miss:
// the letter tile looks better than an upscaled 16px favicon.
//
// Layout is baked into the file: an icon with real transparency is trimmed and fitted
// into the centre 64×64 (on a dark square when the glyph is near white); an opaque icon
// fills the 96×96. SVG is rasterised and ICO decoded before re-encoding.
//
// Failures are recorded misses, and a host that already has a file keeps it when a
// refetch fails. The script exits non-zero only when its own inputs are broken.
import { createHash } from "node:crypto";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import decodeIco from "decode-ico";
import sharp from "sharp";
import lib from "./icon-lib.cjs";

const {
  MIN_SIZE,
  SERVICE,
  catalogHosts,
  choose,
  discoverCandidates,
  isFetchableUrl,
  manifestCandidates,
  needsFetch,
  originCandidates,
  parseDataUri,
  rankCandidates,
  serviceCandidate,
  sniffFormat,
} = lib;

const TIMEOUT = 12000;
const MAX_REDIRECTS = 5;
const MAX_BYTES = 1024 * 1024;
const MAX_PIXELS = 4096 * 4096;
const OUT = 96;
const GLYPH = 64;
const DARK = { r: 42, g: 51, b: 63, alpha: 1 };
const CLEAR = { r: 0, g: 0, b: 0, alpha: 0 };
const headers = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
};
const accept = {
  page: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  image: "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
  manifest: "application/manifest+json,application/json;q=0.9,*/*;q=0.8",
};

const catalogFile = new URL("../data/catalog.json", import.meta.url);
const iconsFile = new URL("../data/icons.json", import.meta.url);
const sourcesFile = new URL("../data/icon-sources.json", import.meta.url);
const iconDir = new URL("../public/icons/", import.meta.url);
const iconFile = (host) => new URL(host + ".webp", iconDir);

function fail(message) {
  console.error("fetch-icons: " + message);
  process.exit(1);
}

// ---- Inputs -------------------------------------------------------------------

const args = process.argv.slice(2);
const options = { all: false, only: [], concurrency: 8 };
for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (arg === "--all") options.all = true;
  else if (arg === "--host") options.only.push((args[++i] || "").toLowerCase().replace(/^www\./, ""));
  else if (arg === "--concurrency") options.concurrency = Number(args[++i]);
  else fail("unknown argument " + arg);
}
if (options.only.includes("")) fail("--host needs a host key, e.g. --host github.com");
if (!Number.isInteger(options.concurrency) || options.concurrency < 1 || options.concurrency > 32)
  fail("--concurrency must be an integer from 1 to 32");

function readJson(url, fallback) {
  let text;
  try {
    text = readFileSync(url, "utf8");
  } catch (error) {
    if (error.code === "ENOENT" && fallback !== undefined) return fallback;
    fail("cannot read " + url.pathname + ": " + error.message);
  }
  try {
    return JSON.parse(text);
  } catch (error) {
    fail(url.pathname + " is not valid JSON: " + error.message);
  }
}

const tree = readJson(catalogFile);
if (!Array.isArray(tree) || !tree.length) fail("data/catalog.json holds no categories");
const hosts = catalogHosts(tree);
if (!hosts.size) fail("data/catalog.json lists no sites");
const sources = readJson(sourcesFile, {});
if (!sources || typeof sources !== "object" || Array.isArray(sources))
  fail("data/icon-sources.json must be an object");
for (const host of options.only)
  if (!hosts.has(host)) fail(host + " is not a host in data/catalog.json");

const today = new Date().toISOString().slice(0, 10);
const queue = [...hosts.entries()].filter(([host, site]) =>
  needsFetch({
    host,
    entry: sources[host],
    catalogIcon: site.icon,
    hasFile: existsSync(iconFile(host)),
    today,
    all: options.all,
    only: options.only,
  }),
);

// ---- Network ------------------------------------------------------------------

class Miss extends Error {}

/** A short reason for a failed request; sets error.origin for network failures. */
function describe(error) {
  if (error instanceof Miss) return error.message;
  if (error.name === "TimeoutError" || error.name === "AbortError") return "timeout";
  const code = error.cause?.code || error.code;
  if (code) return String(code);
  return String(error.cause?.message || error.message).slice(0, 80);
}

async function readBody(response, truncate) {
  const declared = Number(response.headers.get("content-length"));
  if (!truncate && declared > MAX_BYTES) {
    await response.body?.cancel().catch(() => {});
    throw new Miss("larger than 1 MB");
  }
  const chunks = [];
  let total = 0;
  for await (const chunk of response.body ?? []) {
    chunks.push(chunk);
    total += chunk.length;
    if (total > MAX_BYTES) {
      await response.body.cancel().catch(() => {});
      if (!truncate) throw new Miss("larger than 1 MB");
      break;
    }
  }
  return Buffer.concat(chunks).subarray(0, MAX_BYTES);
}

/**
 * GET with our own redirect handling: http(s) on plain DNS names only, at most
 * MAX_REDIRECTS hops, a timeout per hop and a 1 MB body cap (pages are cut at
 * 1 MB instead, their <head> is all we read).
 */
async function get(url, kind) {
  let current = url;
  for (let hop = 0; ; hop++) {
    if (!isFetchableUrl(current)) throw new Miss("not a public http(s) URL");
    let response;
    try {
      response = await fetch(current, {
        headers: { ...headers, Accept: accept[kind] },
        redirect: "manual",
        signal: AbortSignal.timeout(TIMEOUT),
      });
    } catch (error) {
      error.origin = new URL(current).origin;
      throw error;
    }
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      await response.body?.cancel().catch(() => {});
      const location = response.headers.get("location");
      if (!location) throw new Miss("redirect without location");
      if (hop >= MAX_REDIRECTS) throw new Miss("too many redirects");
      current = new URL(location, current).href;
      continue;
    }
    if (!response.ok) {
      await response.body?.cancel().catch(() => {});
      throw new Miss("HTTP " + response.status);
    }
    try {
      return { url: current, body: await readBody(response, kind === "page") };
    } catch (error) {
      if (!(error instanceof Miss)) error.origin = new URL(current).origin;
      throw error;
    }
  }
}

// The favicon service, probed once: null when unreachable. Its answer for a
// name that cannot exist is the generic placeholder, rejected by hash later.
let serviceProbe;
function service() {
  serviceProbe ??= (async () => {
    try {
      const response = await fetch(SERVICE + "?domain=placeholder.invalid&sz=128", {
        headers: { ...headers, Accept: accept.image },
        signal: AbortSignal.timeout(TIMEOUT),
      });
      const body = await readBody(response, false);
      return { placeholder: sha256(body) };
    } catch (error) {
      console.warn("favicon service unreachable (" + describe(error) + "); skipping it");
      return null;
    }
  })();
  return serviceProbe;
}

const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");

// ---- Images -------------------------------------------------------------------

/** Decode any supported format to { format, size, rgba: { data, info } }. */
async function decode(body) {
  const format = sniffFormat(body);
  if (!format) throw new Miss("not an image");
  if (format === "bmp") throw new Miss("BMP not supported");
  let input;
  let width;
  let height;
  if (format === "ico") {
    let images;
    try {
      images = decodeIco(body);
    } catch (error) {
      throw new Miss("bad ICO: " + error.message);
    }
    const best = images.sort(
      (a, b) => b.width * b.height - a.width * a.height || b.bpp - a.bpp,
    )[0];
    if (!best) throw new Miss("empty ICO");
    ({ width, height } = best);
    input =
      best.type === "png"
        ? sharp(Buffer.from(best.data), { limitInputPixels: MAX_PIXELS })
        : sharp(Buffer.from(best.data.buffer, best.data.byteOffset, best.data.byteLength), {
            raw: { width, height, channels: 4 },
          });
  } else if (format === "svg") {
    // Rasterise at about 256px on the longer side; vector icons always qualify.
    const probe = await sharp(body, { density: 72, limitInputPixels: MAX_PIXELS }).metadata();
    const longest = Math.max(probe.width || 0, probe.height || 0) || 256;
    const density = Math.min(2400, Math.max(1, (72 * 256) / longest));
    const png = await sharp(body, { density, limitInputPixels: MAX_PIXELS }).png().toBuffer();
    input = sharp(png);
    ({ width, height } = await sharp(png).metadata());
  } else {
    input = sharp(body, { limitInputPixels: MAX_PIXELS });
    ({ width, height } = await input.metadata());
  }
  if (!width || !height) throw new Miss("no dimensions");
  const rgba = await input
    .ensureAlpha()
    .resize(256, 256, { fit: "inside", withoutEnlargement: true })
    .toColourspace("srgb")
    .raw({ depth: "uchar" })
    .toBuffer({ resolveWithObject: true });
  return { format, size: Math.min(width, height), rgba };
}

/**
 * Bake the layout into a 96×96 WebP:
 * - mostly opaque (≥ 90% of the trimmed box, e.g. a square with rounded
 *   corners) and about square: fill the 96×96;
 * - a fully opaque rectangle that is not square: fit it, on its edge colour;
 * - anything else (real transparency): trim, fit into the centre 64×64,
 *   transparent around it, or on a dark square when the glyph is near white;
 * - wider than 2:1 after trimming: not an icon (a wordmark), rejected.
 */
async function render({ data, info }) {
  const { width, height } = info;
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  let opaque = 0;
  let solid = 0;
  let light = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const alpha = data[i + 3];
      if (alpha <= 16) continue;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (alpha >= 240) opaque++;
      if (alpha > 128) {
        solid++;
        const luma = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
        if (luma > 215) light++;
      }
    }
  }
  if (maxX < 0) throw new Miss("blank image");
  const box = { left: minX, top: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
  const aspect = Math.max(box.width, box.height) / Math.min(box.width, box.height);
  if (aspect > 2) throw new Miss("not square (" + box.width + "×" + box.height + ")");
  const crop = () => sharp(data, { raw: { width, height, channels: 4 } }).extract(box);
  const encode = (image) =>
    image.webp({ quality: 90, alphaQuality: 100, effort: 6 }).toBuffer();

  const area = box.width * box.height;
  if (opaque / area >= 0.9 && aspect <= 1.15) {
    const image = crop().resize(OUT, OUT, { fit: "cover" });
    return { layout: "fill", buffer: await encode(image) };
  }
  if (opaque === area) {
    const background = edgeColour(data, width, box);
    const flat = await crop().resize(OUT, OUT, { fit: "contain", background }).png().toBuffer();
    return { layout: "fit", buffer: await encode(sharp(flat)) };
  }
  const dark = solid > 0 && light / solid > 0.75;
  const glyph = await crop()
    .resize(GLYPH, GLYPH, { fit: "contain", background: CLEAR })
    .png()
    .toBuffer();
  const canvas = sharp({
    create: { width: OUT, height: OUT, channels: 4, background: dark ? DARK : CLEAR },
  }).composite([{ input: glyph, left: (OUT - GLYPH) / 2, top: (OUT - GLYPH) / 2 }]);
  // Composite first, then encode, so the WebP holds the flattened result.
  const flat = await canvas.png().toBuffer();
  return { layout: dark ? "glyph-dark" : "glyph", buffer: await encode(sharp(flat)) };
}

/** The mean colour of the box's outer ring of pixels. */
function edgeColour(data, width, box) {
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  for (let y = box.top; y < box.top + box.height; y++) {
    for (let x = box.left; x < box.left + box.width; x++) {
      const edge =
        y === box.top || y === box.top + box.height - 1 || x === box.left || x === box.left + box.width - 1;
      if (!edge) continue;
      const i = (y * width + x) * 4;
      r += data[i];
      g += data[i + 1];
      b += data[i + 2];
      n++;
    }
  }
  return { r: Math.round(r / n), g: Math.round(g / n), b: Math.round(b / n), alpha: 1 };
}

// ---- One host -----------------------------------------------------------------

async function tryCandidate(candidate, deadOrigins, placeholder) {
  const result = { candidate, size: 0 };
  try {
    let body;
    if (candidate.url.startsWith("data:")) {
      body = parseDataUri(candidate.url);
      if (!body || body.length > MAX_BYTES) throw new Miss("bad data: URI");
    } else {
      const origin = new URL(candidate.url).origin;
      if (deadOrigins.has(origin)) throw new Miss("origin unreachable");
      ({ body } = await get(candidate.url, "image"));
    }
    if (placeholder && sha256(body) === placeholder) throw new Miss("service placeholder");
    const decoded = await decode(body);
    result.format = decoded.format;
    result.size = decoded.size;
    result.rgba = decoded.rgba;
  } catch (error) {
    if (error.origin) deadOrigins.add(error.origin);
    result.error = describe(error);
  }
  return result;
}

async function fetchHost(host, site) {
  const candidates = [];
  const deadOrigins = new Set();
  const origins = [new URL(site.url).origin];
  if (site.icon) {
    let url = site.icon.trim();
    if (!url.startsWith("data:")) {
      try {
        url = new URL(url, site.url).href;
      } catch {
        url = null;
      }
    }
    if (url) candidates.push({ url, kind: "catalog" });
  }
  let pageError = null;
  try {
    const page = await get(site.url, "page");
    const html = new TextDecoder("utf-8").decode(page.body);
    const { icons, manifests } = discoverCandidates(html, page.url);
    candidates.push(...icons);
    const finalOrigin = new URL(page.url).origin;
    if (!origins.includes(finalOrigin)) origins.push(finalOrigin);
    if (manifests[0]) {
      try {
        const manifest = await get(manifests[0], "manifest");
        const json = JSON.parse(new TextDecoder("utf-8").decode(manifest.body));
        candidates.push(...manifestCandidates(json, manifest.url));
      } catch {
        // A broken manifest only removes its icons from the list.
      }
    }
  } catch (error) {
    if (error.origin) deadOrigins.add(error.origin);
    pageError = describe(error);
  }
  for (const origin of origins) candidates.push(...originCandidates(origin));

  const tried = [];
  for (const candidate of rankCandidates(candidates)) {
    const result = await tryCandidate(candidate, deadOrigins);
    tried.push(result);
    if (result.size >= MIN_SIZE && (await renders(result))) break;
  }
  let choice = await pick(tried);
  if (!choice) {
    const state = await service();
    if (state) {
      const result = await tryCandidate(serviceCandidate(host), new Set(), state.placeholder);
      if (result.error) result.error = "service " + result.error;
      tried.push(result);
      choice = await pick(tried);
    }
  }
  if (choice) return { ok: true, choice };

  const sizes = tried.filter((t) => t.size > 0).map((t) => t.size);
  const rejected = tried.filter((t) => t.rejected).map((t) => t.rejected);
  const errors = [...new Set(tried.map((t) => t.error).filter(Boolean))];
  let reason;
  if (rejected.length) reason = rejected[0];
  else if (sizes.length) reason = "icons too small (largest " + Math.max(...sizes) + "px)";
  else reason = (pageError ? "page " + pageError + "; " : "") + "no image (" + (errors.slice(0, 2).join(", ") || "none declared") + ")";
  return { ok: false, reason };
}

// render() may reject a decoded candidate (a wordmark wider than 2:1, a blank
// image); keep its result so choose() can skip it.
async function renders(result) {
  if (result.buffer || result.rejected) return Boolean(result.buffer);
  try {
    const { buffer, layout } = await render(result.rgba);
    result.buffer = buffer;
    result.layout = layout;
    return true;
  } catch (error) {
    result.rejected = describe(error);
    result.size = 0;
    return false;
  } finally {
    result.rgba = undefined;
  }
}

async function pick(tried) {
  for (;;) {
    const choice = choose(tried);
    if (!choice) return null;
    if (await renders(choice)) return choice;
  }
}

// ---- Run ----------------------------------------------------------------------

const results = new Map();
let next = 0;
async function worker() {
  while (next < queue.length) {
    const [host, site] = queue[next++];
    let outcome;
    try {
      outcome = await fetchHost(host, site);
    } catch (error) {
      outcome = { ok: false, reason: "error " + describe(error) };
    }
    results.set(host, outcome);
    const { choice } = outcome;
    const line = outcome.ok
      ? "  ok  " + host + "  " + [choice.candidate.kind, choice.format, choice.size + "px", choice.layout].join(" ")
      : "miss  " + host + "  " + outcome.reason;
    console.log(line);
  }
}

console.log(
  "fetch-icons: " + queue.length + " of " + hosts.size + " hosts to fetch" +
    (options.all ? " (--all)" : options.only.length ? " (--host)" : ""),
);
await Promise.all(Array.from({ length: Math.min(options.concurrency, queue.length) }, worker));

// Write everything at the end, so an interrupted run changes nothing.
mkdirSync(iconDir, { recursive: true });
const kept = [];
const byKind = {};
for (const [host, outcome] of results) {
  const site = hosts.get(host);
  if (outcome.ok) {
    const { candidate, format, size, buffer } = outcome.choice;
    writeFileSync(iconFile(host), buffer);
    const source = candidate.url.startsWith("data:")
      ? candidate.url.slice(0, candidate.url.search(/[;,]/)) + " (inline in " + site.url + ")"
      : candidate.url;
    sources[host] = { source, kind: candidate.kind, format, size, date: today };
    byKind[candidate.kind] = (byKind[candidate.kind] || 0) + 1;
  } else if (existsSync(iconFile(host))) {
    // Keep a working icon (and its record) when a refetch fails.
    kept.push(host);
    continue;
  } else {
    sources[host] = { miss: outcome.reason, date: today };
  }
  if (site.icon) sources[host].catalogIcon = site.icon;
}

let removed = 0;
for (const name of readdirSync(iconDir)) {
  const host = name.endsWith(".webp") ? name.slice(0, -5) : null;
  if (host && hosts.has(host)) continue;
  unlinkSync(new URL(name, iconDir));
  removed++;
}
for (const host of Object.keys(sources)) if (!hosts.has(host)) delete sources[host];

const byKey = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const icons = [...hosts.keys()].filter((host) => existsSync(iconFile(host))).sort(byKey);
const sortedSources = Object.fromEntries(Object.entries(sources).sort(([a], [b]) => byKey(a, b)));
writeFileSync(iconsFile, JSON.stringify(icons, null, 2) + "\n");
writeFileSync(sourcesFile, JSON.stringify(sortedSources, null, 2) + "\n");

const fetched = [...results.values()].filter((r) => r.ok).length;
const misses = [...results].filter(([host, r]) => !r.ok && !kept.includes(host));
const summary = [
  "fetch-icons: " + fetched + " fetched, " + misses.length + " missed, " +
    kept.length + " kept after a failed refetch, " + removed + " removed",
  "by source: " + (Object.entries(byKind).map(([k, n]) => k + " " + n).join(", ") || "none"),
  "icons: " + icons.length + " of " + hosts.size + " hosts",
];
console.log(summary.join("\n"));
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(
    process.env.GITHUB_STEP_SUMMARY,
    "### Site icons\n\n" + summary.map((line) => "- " + line).join("\n") + "\n" +
      (misses.length
        ? "\n" + misses.map(([host, r]) => "- miss `" + host + "`: " + r.reason).join("\n") + "\n"
        : ""),
  );
}
