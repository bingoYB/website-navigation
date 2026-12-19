// Topics and articles: repository Markdown with YAML frontmatter, parsed at
// build time. Pages depend only on the exports below, so the content source
// (files today, maybe a private repo or Supabase later) can be swapped here.
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { Marked, type Tokens } from "marked";
import { z } from "zod";
import { categories, sites as catalogSites } from "./index";
import { guides } from "./guides";
import type { Site } from "./schema";
import { assetPath } from "../utils/assetPath";

export const slugPattern = /^[a-z0-9-]+$/;

const text = z.string().trim().min(1);
const length = (value: string) => Array.from(value).length;
const description = text.refine(
  (value) => length(value) >= 80 && length(value) <= 160,
  "description 需为 80–160 字",
);
// YAML parses bare dates (2026-12-19) as Date objects at UTC midnight.
const day = z.preprocess(
  (value) =>
    value instanceof Date && !Number.isNaN(value.getTime())
      ? value.toISOString().slice(0, 10)
      : value,
  z.iso.date(),
);
const categoryId = z.string().regex(/^[a-z][a-z0-9-]*$/);
const faq = z
  .array(z.strictObject({ q: text, a: text }))
  .optional()
  .default([]);

export const topicSchema = z.strictObject({
  title: text,
  description,
  category: categoryId.optional(),
  updated: day,
  sections: z
    .array(
      z.strictObject({
        heading: text,
        intro: text.optional(),
        sites: z.array(z.strictObject({ url: z.httpUrl(), note: text })).min(1),
      }),
    )
    .min(1),
  faq,
  related: z.array(z.string().regex(slugPattern)).optional().default([]),
});

export const articleSchema = z
  .strictObject({
    title: text,
    description,
    site: z.httpUrl(),
    category: categoryId.optional(),
    tags: z.array(text),
    published: day,
    updated: day,
    sources: z
      .array(
        z.strictObject({ title: text, url: z.url({ protocol: /^https$/ }) }),
      )
      .min(1),
    faq,
    alternatives: z.array(z.httpUrl()).optional().default([]),
  })
  .refine((value) => value.updated >= value.published, {
    message: "updated 不能早于 published",
    path: ["updated"],
  });

export type Faq = { q: string; a: string };
export type TopicEntry = { site: Site; note: string };
export type Topic = {
  slug: string;
  title: string;
  description: string;
  category?: string;
  updated: string;
  sections: { heading: string; intro?: string; sites: TopicEntry[] }[];
  faq: Faq[];
  related: string[];
  /** Raw Markdown body and its rendered HTML. */
  body: string;
  html: string;
};
export type Article = {
  slug: string;
  title: string;
  description: string;
  site: Site;
  /** False when the catalog marks the site disabled: no outbound link. */
  available: boolean;
  category?: string;
  tags: string[];
  published: string;
  updated: string;
  sources: { title: string; url: string }[];
  faq: Faq[];
  alternatives: Site[];
  /** Slug of the matching /tools/[slug] guide, if any. */
  guide?: string;
  body: string;
  html: string;
};

export type Source = { slug: string; source: string };
export type Context = {
  sites: Site[];
  categories: string[];
  guides: { slug: string; site: Site }[];
  warn?: (message: string) => void;
};

function key(url: string) {
  const { hostname, pathname } = new URL(url);
  return {
    host: hostname.toLowerCase().replace(/^www\./, ""),
    path: pathname.replace(/\/+$/, "") || "/",
  };
}

/**
 * Find a catalog site by hostname, ignoring protocol and "www.". When one
 * host has several entries (e.g. GitHub repositories), the path decides.
 * Enabled entries win over disabled ones.
 */
export function findSite(url: string, sites: Site[]): Site | undefined {
  const target = key(url);
  let best: Site | undefined;
  let bestScore = 0;
  for (const site of sites) {
    const candidate = key(site.url);
    if (candidate.host !== target.host) continue;
    const related =
      candidate.path === target.path
        ? 2
        : target.path === "/" ||
            candidate.path === "/" ||
            target.path.startsWith(candidate.path + "/") ||
            candidate.path.startsWith(target.path + "/")
          ? 1
          : 0;
    if (!related) continue;
    const score = related * 2 + (site.disabled ? 0 : 1);
    if (score > bestScore) [best, bestScore] = [site, score];
  }
  return best;
}

export const sameSite = (a: string, b: string) => {
  const [x, y] = [key(a), key(b)];
  return x.host === y.host && x.path === y.path;
};

function parse<T extends z.ZodType>(schema: T, data: unknown, file: string) {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new Error(
      file + " frontmatter 无效：\n" + z.prettifyError(result.error),
    );
  }
  return result.data as z.output<T>;
}

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const internal = (href: string) =>
  href.startsWith("/") && !href.startsWith("//");

type RenderOptions = {
  /** False for a site path whose page was not generated. */
  exists?: (path: string) => boolean;
  warn?: (message: string) => void;
};

/**
 * Render trusted Markdown. Body headings start at h2 (the page owns the h1),
 * absolute site paths get the base path and external links open outbound.
 * Links to pages that were not generated degrade to plain text.
 */
export function renderMarkdown(
  source: string,
  file: string,
  { exists, warn = console.warn }: RenderOptions = {},
): string {
  const marked = new Marked({ gfm: true, async: false });
  marked.use({
    renderer: {
      heading({ tokens, depth }: Tokens.Heading) {
        if (depth === 1) throw new Error(file + "：正文标题请从 ## 开始");
        return `<h${depth}>${this.parser.parseInline(tokens)}</h${depth}>\n`;
      },
      link({ href, title, tokens }: Tokens.Link) {
        const label = this.parser.parseInline(tokens);
        const attrs = title ? ` title="${escapeHtml(title)}"` : "";
        if (internal(href)) {
          if (exists && !exists(href)) {
            warn(
              `[content] ${file}: 站内链接 ${href} 对应的页面未生成，已改为纯文本`,
            );
            return label;
          }
          return `<a href="${escapeHtml(assetPath(href))}"${attrs}>${label}</a>`;
        }
        if (/^https?:\/\//i.test(href)) {
          return `<a href="${escapeHtml(href)}"${attrs} target="_blank" rel="nofollow noopener noreferrer" data-outbound="">${label}</a>`;
        }
        return `<a href="${escapeHtml(href)}"${attrs}>${label}</a>`;
      },
      image({ href, title, text: alt }: Tokens.Image) {
        const src = internal(href) ? assetPath(href) : href;
        const attrs = title ? ` title="${escapeHtml(title)}"` : "";
        return `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}"${attrs} loading="lazy">`;
      },
    },
  });
  return (marked.parse(source) as string).trim();
}

function unique(items: Source[], kind: string) {
  const seen = new Set<string>();
  for (const { slug } of items) {
    if (!slugPattern.test(slug)) {
      throw new Error(kind + " slug 只能包含小写字母、数字和连字符：" + slug);
    }
    if (seen.has(slug)) throw new Error(kind + " slug 重复：" + slug);
    seen.add(slug);
  }
}

const knownCategory = (id: string | undefined, context: Context) =>
  id && context.categories.includes(id) ? id : undefined;

export function buildTopic(
  { slug, source }: Source,
  context: Context,
): Topic | null {
  const file = "content/topics/" + slug + ".md";
  const warn = context.warn ?? console.warn;
  const { data, content } = matter(source);
  const meta = parse(topicSchema, data, file);
  const listed = new Set<string>();
  const sections = meta.sections
    .map(({ heading, intro, sites }) => ({
      heading,
      intro,
      sites: sites.flatMap(({ url, note }) => {
        const site = findSite(url, context.sites);
        if (!site || site.disabled) {
          warn(
            `[content] ${file}: ${url} ${site ? "已失效" : "不在目录中"}，已跳过`,
          );
          return [];
        }
        if (listed.has(site.url)) {
          warn(`[content] ${file}: ${url} 重复引用，已跳过`);
          return [];
        }
        listed.add(site.url);
        return [{ site, note }];
      }),
    }))
    .filter((section) => section.sites.length);
  if (listed.size < 3) {
    warn(`[content] ${file}: 有效网站少于 3 个，本页不生成`);
    return null;
  }
  return {
    slug,
    title: meta.title,
    description: meta.description,
    category: knownCategory(meta.category, context),
    updated: meta.updated,
    sections,
    faq: meta.faq,
    related: meta.related.filter((item) => item !== slug),
    body: content,
    html: renderMarkdown(content, file),
  };
}

export function buildArticle(
  { slug, source }: Source,
  context: Context,
): Article | null {
  const file = "content/articles/" + slug + ".md";
  const warn = context.warn ?? console.warn;
  const { data, content } = matter(source);
  const meta = parse(articleSchema, data, file);
  const site = findSite(meta.site, context.sites);
  if (!site) {
    warn(`[content] ${file}: 主站点 ${meta.site} 不在目录中，本页不生成`);
    return null;
  }
  const seen = new Set([site.url]);
  const alternatives = meta.alternatives.flatMap((url) => {
    const item = findSite(url, context.sites);
    if (!item || item.disabled) {
      warn(
        `[content] ${file}: ${url} ${item ? "已失效" : "不在目录中"}，已跳过`,
      );
      return [];
    }
    if (seen.has(item.url)) return [];
    seen.add(item.url);
    return [item];
  });
  return {
    slug,
    title: meta.title,
    description: meta.description,
    site,
    available: !site.disabled,
    category: knownCategory(meta.category, context),
    tags: meta.tags,
    published: meta.published,
    updated: meta.updated,
    sources: meta.sources,
    faq: meta.faq,
    alternatives,
    guide: context.guides.find((g) => sameSite(g.site.url, site.url))?.slug,
    body: content,
    html: renderMarkdown(content, file),
  };
}

const newestFirst = (a: { updated: string; slug: string }, b: typeof a) =>
  b.updated.localeCompare(a.updated) || a.slug.localeCompare(b.slug);

export function buildContent(
  input: { topics: Source[]; articles: Source[] },
  context: Context,
) {
  unique(input.topics, "专题");
  unique(input.articles, "文章");
  const topics = input.topics
    .map((item) => buildTopic(item, context))
    .filter(Boolean)
    .sort(newestFirst);
  const slugs = new Set(topics.map((topic) => topic.slug));
  for (const topic of topics) {
    topic.related = topic.related.filter((slug) => {
      if (slugs.has(slug)) return true;
      (context.warn ?? console.warn)(
        `[content] content/topics/${topic.slug}.md: 相关专题 ${slug} 不存在，已忽略`,
      );
      return false;
    });
  }
  const articles = input.articles
    .map((item) => buildArticle(item, context))
    .filter(Boolean)
    .sort(newestFirst);
  // Pages can drop with the catalog, so resolve body links once all are known.
  const pages = new Set([
    ...topics.map((topic) => "/topics/" + topic.slug),
    ...articles.map((article) => "/articles/" + article.slug),
    ...context.guides.map((guide) => "/tools/" + guide.slug),
  ]);
  const exists = (href: string) => {
    const page = href.split(/[?#]/)[0].replace(/\/+$/, "");
    return !/^\/(topics|articles|tools)\/[^/]+$/.test(page) || pages.has(page);
  };
  const warn = context.warn ?? console.warn;
  for (const [kind, items] of [
    ["topics", topics],
    ["articles", articles],
  ] as const) {
    for (const item of items) {
      const file = `content/${kind}/${item.slug}.md`;
      item.html = renderMarkdown(item.body, file, { exists, warn });
    }
  }
  return { topics, articles };
}

export function readSources(directory: string): Source[] {
  if (!fs.existsSync(directory)) return [];
  return fs
    .readdirSync(directory)
    .filter((name) => name.endsWith(".md"))
    .sort()
    .map((name) => ({
      slug: name.slice(0, -3),
      source: fs.readFileSync(path.join(directory, name), "utf8"),
    }));
}

const root = path.join(process.cwd(), "content");
export const { topics, articles } = buildContent(
  {
    topics: readSources(path.join(root, "topics")),
    articles: readSources(path.join(root, "articles")),
  },
  {
    sites: catalogSites,
    categories: categories.map((tab) => tab.id),
    guides,
  },
);

/**
 * Static export refuses a dynamic route without params, so an empty
 * collection (e.g. every referenced site was removed from the catalog)
 * gets one placeholder that renders the 404 page. "_" never appears in
 * real slugs.
 */
export const emptySlug = "_none";
export const staticParams = (items: { slug: string }[]) =>
  items.length ? items.map(({ slug }) => ({ slug })) : [{ slug: emptySlug }];

export const findTopic = (slug: string) => topics.find((t) => t.slug === slug);
export const findArticle = (slug: string) =>
  articles.find((a) => a.slug === slug);

/** Catalog URL → article slug, for the 「介绍」 link on cards. */
export const articleLinks: Record<string, string> = Object.fromEntries(
  articles.map((article) => [article.site.url, article.slug]),
);

export const articleForGuide = (slug: string) =>
  articles.find((article) => article.guide === slug);

export const topicsFor = (category: string) =>
  topics.filter((topic) => topic.category === category);

/** Explicit related topics first, then others from the same category. */
export function relatedTopics(topic: Topic, limit = 6) {
  const picked = [
    ...topic.related.map(findTopic),
    ...(topic.category ? topicsFor(topic.category) : []),
  ].filter((item) => item && item.slug !== topic.slug);
  return [...new Set(picked)].slice(0, limit);
}

export const topicSiteCount = (topic: Topic) =>
  topic.sections.reduce((sum, section) => sum + section.sites.length, 0);

export const newest = (items: { updated: string }[]) =>
  items.reduce<string | undefined>(
    (latest, item) =>
      !latest || item.updated > latest ? item.updated : latest,
    undefined,
  );
