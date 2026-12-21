// Pure helpers for scripts/fetch-icons.mjs: host keys, candidate discovery and
// ranking, and the retry decision. No network or file access here, so Jest can
// load this CommonJS module directly (tests/units/fetchIcons.test.ts).
"use strict";

/** A decoded icon at least this size (shorter side, px) is taken at once. */
const MIN_SIZE = 48;
/** Without one, the largest icon at least this size is taken. */
const FALLBACK_SIZE = 32;
/** A host that missed is tried again after this many days. */
const RETRY_DAYS = 7;
/** The public favicon service, asked only when every other candidate failed. */
const SERVICE = "https://www.google.com/s2/favicons";

/**
 * The key SiteIcon looks icons up by: the lower-cased hostname without a
 * leading "www.". Null when the URL does not parse.
 */
function hostKey(url) {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
}

/**
 * Plain public DNS names only: at least two labels, a letter-led top-level
 * label (which rules out IPv4 literals; IPv6 literals carry brackets), and no
 * localhost, .local or .internal names.
 */
function isPlainHost(host) {
  if (typeof host !== "string" || !host || host.length > 253) return false;
  const label = "[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?";
  const tld = "[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?";
  if (!new RegExp("^(?:" + label + "\\.)+" + tld + "$").test(host)) return false;
  return !/(?:^|\.)(?:localhost|local|internal)$/.test(host);
}

/** True for an http(s) URL without credentials on a plain DNS name. */
function isFetchableUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  return (
    (url.protocol === "https:" || url.protocol === "http:") &&
    !url.username &&
    !url.password &&
    isPlainHost(url.hostname)
  );
}

/** The icon key for a catalog URL, or null when the host gets no icon. */
function iconKey(url) {
  const key = hostKey(url);
  return key && isFetchableUrl(url) && isPlainHost(key) ? key : null;
}

/** An image data: URI (inline icon) small enough to decode, or null. */
function parseDataUri(value) {
  const match = /^data:(image\/[a-z0-9.+-]+)?((?:;[^,;]*)*?)(;base64)?,(.*)$/is.exec(
    value || "",
  );
  if (!match || !match[1]) return null;
  const payload = match[4];
  try {
    return match[3]
      ? Buffer.from(payload, "base64")
      : Buffer.from(decodeURIComponent(payload), "utf8");
  } catch {
    return null;
  }
}

/** The format a buffer holds, by its leading bytes, or null for anything else. */
function sniffFormat(buffer) {
  if (!buffer || buffer.length < 4) return null;
  const b = buffer;
  const ascii = (start, end) => b.subarray(start, end).toString("latin1");
  if (b[0] === 0x89 && ascii(1, 4) === "PNG") return "png";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (ascii(0, 4) === "GIF8") return "gif";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "webp";
  if (ascii(4, 8) === "ftyp" && /^(avif|avis)$/.test(ascii(8, 12))) return "avif";
  if (b[0] === 0 && b[1] === 0 && (b[2] === 1 || b[2] === 2) && b[3] === 0)
    return "ico";
  if (ascii(0, 2) === "BM") return "bmp";
  const head = b
    .subarray(0, 4096)
    .toString("utf8")
    .replace(/^\uFEFF/, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .trimStart()
    .toLowerCase();
  if (/^(?:<\?xml|<!doctype svg|<svg)/.test(head) && head.includes("<svg"))
    return "svg";
  return null;
}

const entities = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">" };
function decodeEntities(value) {
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all, name) => {
    if (name[0] !== "#") return entities[name.toLowerCase()] ?? all;
    const code =
      name[1] === "x" || name[1] === "X"
        ? parseInt(name.slice(2), 16)
        : parseInt(name.slice(1), 10);
    return Number.isFinite(code) ? String.fromCodePoint(code) : all;
  });
}

/** Attributes of one start tag, names lower-cased, values entity-decoded. */
function attributes(tag) {
  const result = {};
  const pattern =
    /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  const body = tag.replace(/^<[a-z]+/i, "").replace(/\/?>$/, "");
  for (const [, name, a, b, c] of body.matchAll(pattern)) {
    const key = name.toLowerCase();
    if (!(key in result)) result[key] = decodeEntities(a ?? b ?? c ?? "");
  }
  return result;
}

/** The largest dimension a "sizes" value declares; Infinity for "any". */
function declaredSize(sizes) {
  if (!sizes) return 0;
  let best = 0;
  for (const token of String(sizes).toLowerCase().split(/\s+/)) {
    if (token === "any") return Infinity;
    const match = /^(\d+)x(\d+)$/.exec(token);
    if (match) best = Math.max(best, Math.min(+match[1], +match[2]));
  }
  return best;
}

function isSvg(type, url) {
  return (
    /svg/i.test(type || "") ||
    /\.svgz?(?:$|[?#])/i.test(url) ||
    /^data:image\/svg/i.test(url)
  );
}

function resolve(href, base) {
  if (!href) return null;
  const value = href.trim();
  if (/^data:image\//i.test(value)) return value;
  try {
    const url = new URL(value, base);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

/**
 * Icons a page declares in its <link> tags: apple-touch-icon(s), rel=icon and
 * the web app manifest URL. Mask icons (single-colour Safari masks) are left out.
 */
function discoverCandidates(html, pageUrl) {
  const source = String(html || "").replace(/<!--[\s\S]*?-->/g, "");
  const baseTag = /<base\b[^>]*>/i.exec(source);
  let base = pageUrl;
  if (baseTag) {
    const href = resolve(attributes(baseTag[0]).href, pageUrl);
    if (href && !href.startsWith("data:")) base = href;
  }
  const icons = [];
  const manifests = [];
  for (const [tag] of source.matchAll(/<link\b[^>]*>/gi)) {
    const attrs = attributes(tag);
    const rel = (attrs.rel || "").toLowerCase().split(/\s+/).filter(Boolean);
    const url = resolve(attrs.href, base);
    if (!url) continue;
    if (rel.includes("manifest")) {
      if (!url.startsWith("data:") && !manifests.includes(url)) manifests.push(url);
      continue;
    }
    let kind = null;
    if (rel.includes("apple-touch-icon") || rel.includes("apple-touch-icon-precomposed"))
      kind = "touch-icon";
    else if (rel.includes("icon")) kind = "link-icon";
    if (!kind) continue;
    const svg = isSvg(attrs.type, url);
    icons.push({ url, kind, size: svg ? Infinity : declaredSize(attrs.sizes), svg });
  }
  return { icons, manifests };
}

/**
 * Icons a web app manifest lists. Monochrome-only icons are left out; maskable
 * ones rank after "any" icons (see rankCandidates).
 */
function manifestCandidates(manifest, manifestUrl) {
  const list = manifest && Array.isArray(manifest.icons) ? manifest.icons : [];
  const result = [];
  for (const icon of list) {
    if (!icon || typeof icon.src !== "string") continue;
    const purpose = String(icon.purpose || "any").toLowerCase().split(/\s+/);
    if (!purpose.includes("any") && !purpose.includes("maskable")) continue;
    const url = resolve(icon.src, manifestUrl);
    if (!url) continue;
    const svg = isSvg(icon.type, url);
    result.push({
      url,
      kind: "manifest",
      size: svg ? Infinity : declaredSize(icon.sizes),
      svg,
      maskable: !purpose.includes("any"),
    });
  }
  return result;
}

/** The two well-known icon paths at an origin. */
function originCandidates(origin) {
  return [
    { url: origin + "/apple-touch-icon.png", kind: "origin-touch-icon" },
    { url: origin + "/favicon.ico", kind: "origin-favicon" },
  ];
}

/** The favicon service's URL for a host. */
function serviceCandidate(host) {
  return {
    url: SERVICE + "?domain=" + encodeURIComponent(host) + "&sz=128",
    kind: "service",
  };
}

/**
 * Order: the catalog icon; touch icons; rel=icon with sizes (or SVG);
 * manifest icons; rel=icon without sizes; the origin's /apple-touch-icon.png
 * and /favicon.ico. Within a group, larger declared sizes first, then
 * document order. Duplicate URLs keep their first place.
 */
function rankCandidates(candidates) {
  const group = (c) => {
    switch (c.kind) {
      case "catalog":
        return 0;
      case "touch-icon":
        return 1;
      case "link-icon":
        return c.size > 0 ? 2 : 4;
      case "manifest":
        return 3;
      case "origin-touch-icon":
        return 5;
      case "origin-favicon":
        return 6;
      default:
        return 7;
    }
  };
  const seen = new Set();
  return candidates
    .map((candidate, index) => ({ candidate, index }))
    .sort(
      (a, b) =>
        group(a.candidate) - group(b.candidate) ||
        (a.candidate.maskable ? 1 : 0) - (b.candidate.maskable ? 1 : 0) ||
        (b.candidate.size || 0) - (a.candidate.size || 0) ||
        a.index - b.index,
    )
    .map(({ candidate }) => candidate)
    .filter((candidate) => {
      if (seen.has(candidate.url)) return false;
      seen.add(candidate.url);
      return true;
    });
}

/**
 * Given the decoded candidates in the order they were tried ({ size } is the
 * shorter side in px), the one to use: the first at least MIN_SIZE, else the
 * largest at least FALLBACK_SIZE (earliest on a tie), else null.
 */
function choose(results) {
  const decoded = results.filter((result) => result && result.size > 0);
  const first = decoded.find((result) => result.size >= MIN_SIZE);
  if (first) return first;
  let best = null;
  for (const result of decoded) {
    if (result.size >= FALLBACK_SIZE && (!best || result.size > best.size))
      best = result;
  }
  return best;
}

function daysBetween(from, to) {
  return (Date.parse(to) - Date.parse(from)) / 86400000;
}

/**
 * Whether a host is fetched in this run.
 *   entry        its data/icon-sources.json record, if any
 *   catalogIcon  the catalog `icon` value now ("" when none)
 *   hasFile      public/icons/<host>.webp exists
 *   today        YYYY-MM-DD
 *   all          the --all flag
 *   only         host keys given with --host (empty or absent: none)
 */
function needsFetch({ host, entry, catalogIcon, hasFile, today, all, only }) {
  if (only && only.length) return only.includes(host);
  if (all) return true;
  if (entry && (entry.catalogIcon || "") !== (catalogIcon || "")) return true;
  if (hasFile) return false;
  if (entry && entry.miss && entry.date && daysBetween(entry.date, today) < RETRY_DAYS)
    return false;
  return true;
}

/**
 * Per host key, the first catalog site using it and the first `icon` value
 * set on any of its sites. Hosts that get no icon are left out.
 */
function catalogHosts(tree) {
  const hosts = new Map();
  for (const category of tree) {
    for (const group of category.sub || []) {
      for (const site of group.item || []) {
        const key = site && typeof site.url === "string" ? iconKey(site.url) : null;
        if (!key) continue;
        const current = hosts.get(key);
        if (!current) hosts.set(key, { url: site.url, icon: site.icon || "" });
        else if (!current.icon && site.icon) current.icon = site.icon;
      }
    }
  }
  return hosts;
}

module.exports = {
  MIN_SIZE,
  FALLBACK_SIZE,
  RETRY_DAYS,
  SERVICE,
  hostKey,
  isPlainHost,
  isFetchableUrl,
  iconKey,
  parseDataUri,
  sniffFormat,
  attributes,
  declaredSize,
  discoverCandidates,
  manifestCandidates,
  originCandidates,
  serviceCandidate,
  rankCandidates,
  choose,
  needsFetch,
  catalogHosts,
};
