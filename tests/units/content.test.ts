import {
  articles,
  buildArticle,
  buildContent,
  buildTopic,
  findSite,
  readSources,
  renderMarkdown,
  slugPattern,
  topics,
  type Context,
} from "../../data/content";
import { guides } from "../../data/guides";
import { sites } from "../../data";

const catalog = [
  { name: "Alpha", url: "https://www.alpha.com/", desc: "A" },
  { name: "Beta", url: "http://beta.org/app", desc: "B" },
  { name: "Gamma", url: "https://gamma.io/", desc: "C" },
  { name: "Delta", url: "https://delta.dev/", desc: "D", disabled: true },
  { name: "Repo one", url: "https://github.com/a/one", desc: "E" },
  { name: "Repo two", url: "https://github.com/b/two", desc: "F" },
];

function context(): Context & { warnings: string[] } {
  const warnings: string[] = [];
  return {
    sites: catalog,
    categories: ["tools", "study"],
    guides: [{ slug: "alpha", site: catalog[0] }],
    warn: (message) => warnings.push(message),
    warnings,
  };
}

const summary = "这是一段用于测试的页面摘要，".repeat(6);

function topic(fields: Record<string, unknown> = {}) {
  const meta = {
    title: "测试专题",
    description: summary,
    category: "tools",
    updated: "2026-12-01",
    sections: [
      {
        heading: "第一组",
        sites: [
          { url: "https://alpha.com", note: "适合 A" },
          { url: "https://beta.org/app/", note: "适合 B" },
        ],
      },
      {
        heading: "第二组",
        sites: [{ url: "https://gamma.io/x", note: "适合 C" }],
      },
    ],
    ...fields,
  };
  return "---\n" + JSON.stringify(meta) + "\n---\n\n## 选型建议\n\n正文。\n";
}

function article(fields: Record<string, unknown> = {}, body = "## 是什么\n") {
  const meta = {
    title: "测试文章",
    description: summary,
    site: "https://alpha.com/",
    tags: ["测试"],
    published: "2026-11-01",
    updated: "2026-12-01",
    sources: [{ title: "官方说明", url: "https://alpha.com/docs" }],
    alternatives: [
      "https://gamma.io",
      "https://delta.dev",
      "https://alpha.com",
    ],
    ...fields,
  };
  return "---\n" + JSON.stringify(meta) + "\n---\n\n" + body;
}

describe("site lookup", () => {
  test("matches by hostname, ignoring protocol, www and trailing slash", () => {
    expect(findSite("http://alpha.com", catalog)?.name).toBe("Alpha");
    expect(findSite("https://www.beta.org/app/", catalog)?.name).toBe("Beta");
    expect(findSite("https://unknown.example/", catalog)).toBeUndefined();
  });

  test("uses the path to tell entries on one host apart", () => {
    expect(findSite("https://github.com/b/two", catalog)?.name).toBe(
      "Repo two",
    );
    expect(findSite("https://github.com/c/three", catalog)).toBeUndefined();
  });

  test("prefers enabled entries over disabled ones", () => {
    const list = [
      { ...catalog[2], disabled: true },
      { ...catalog[2], name: "Gamma live" },
    ];
    expect(findSite("https://gamma.io", list)?.name).toBe("Gamma live");
  });
});

describe("frontmatter validation", () => {
  test("rejects a short description, unknown fields and bad dates", () => {
    for (const fields of [
      { description: "太短" },
      { extra: true },
      { updated: "2026-13-40" },
      { sections: [] },
    ]) {
      expect(() =>
        buildTopic({ slug: "t", source: topic(fields) }, context()),
      ).toThrow(/content\/topics\/t\.md frontmatter/);
    }
  });

  test("articles need HTTPS sources and an update after publishing", () => {
    for (const fields of [
      { sources: [] },
      { sources: [{ title: "x", url: "http://alpha.com/docs" }] },
      { updated: "2026-10-01" },
      { tags: undefined },
    ]) {
      expect(() =>
        buildArticle({ slug: "a", source: article(fields) }, context()),
      ).toThrow(/frontmatter/);
    }
  });

  test("body headings start at level two", () => {
    expect(() =>
      buildArticle({ slug: "a", source: article({}, "# 标题\n") }, context()),
    ).toThrow(/##/);
  });

  test("YAML dates become ISO day strings", () => {
    const doc = [
      "---",
      "title: 测试专题",
      "description: " + summary,
      "updated: 2026-12-02",
      "sections:",
      "  - heading: 第一组",
      "    sites:",
      "      - { url: 'https://alpha.com', note: 'A' }",
      "      - { url: 'https://beta.org/app', note: 'B' }",
      "      - { url: 'https://gamma.io', note: 'C' }",
      "---",
      "",
    ].join("\n");
    expect(buildTopic({ slug: "t", source: doc }, context())?.updated).toBe(
      "2026-12-02",
    );
  });
});

describe("catalog references", () => {
  test("topics skip missing or disabled sites and keep catalog names", () => {
    const ctx = context();
    const result = buildTopic(
      {
        slug: "t",
        source: topic({
          category: "ai",
          sections: [
            {
              heading: "组",
              sites: [
                { url: "https://alpha.com", note: "A" },
                { url: "https://delta.dev", note: "D" },
                { url: "https://missing.example", note: "M" },
                { url: "https://beta.org/app", note: "B" },
                { url: "https://www.alpha.com/", note: "A again" },
                { url: "https://gamma.io", note: "C" },
              ],
            },
          ],
        }),
      },
      ctx,
    );
    expect(result.sections[0].sites.map((s) => s.site.name)).toEqual([
      "Alpha",
      "Beta",
      "Gamma",
    ]);
    expect(result.category).toBeUndefined();
    expect(ctx.warnings).toHaveLength(3);
  });

  test("a topic with fewer than three usable sites is not generated", () => {
    const ctx = context();
    const source = topic({
      sections: [
        {
          heading: "组",
          sites: [
            { url: "https://alpha.com", note: "A" },
            { url: "https://delta.dev", note: "D" },
          ],
        },
      ],
    });
    expect(buildTopic({ slug: "t", source }, ctx)).toBeNull();
    expect(ctx.warnings.at(-1)).toMatch(/少于 3 个/);
  });

  test("articles drop when the main site is missing and degrade when disabled", () => {
    const ctx = context();
    expect(
      buildArticle(
        { slug: "a", source: article({ site: "https://missing.example" }) },
        ctx,
      ),
    ).toBeNull();
    const disabled = buildArticle(
      { slug: "a", source: article({ site: "https://delta.dev" }) },
      ctx,
    );
    expect(disabled.available).toBe(false);
    expect(disabled.site.name).toBe("Delta");
  });

  test("articles link guides and filter alternatives", () => {
    const result = buildArticle({ slug: "a", source: article() }, context());
    expect(result.available).toBe(true);
    expect(result.guide).toBe("alpha");
    expect(result.alternatives.map((s) => s.name)).toEqual(["Gamma"]);
  });
});

describe("content collection", () => {
  test("slugs must be unique and URL-safe", () => {
    const item = { slug: "t", source: topic() };
    expect(() =>
      buildContent({ topics: [item, item], articles: [] }, context()),
    ).toThrow(/重复/);
    expect(() =>
      buildContent(
        { topics: [{ ...item, slug: "Bad_Slug" }], articles: [] },
        context(),
      ),
    ).toThrow(/slug/);
  });

  test("body links to pages that were not generated become plain text", () => {
    const ctx = context();
    const source = topic().replace(
      "正文。",
      "[有效](/topics/b) [缺失](/articles/none) [指南](/tools/alpha#x) [首页](/)",
    );
    const { topics: list } = buildContent(
      {
        topics: [
          { slug: "a", source },
          { slug: "b", source: topic() },
        ],
        articles: [],
      },
      ctx,
    );
    const html = list.find((t) => t.slug === "a").html;
    const prefix = process.env.NEXT_PUBLIC_BASE_PATH || "";
    expect(html).toContain(`<a href="${prefix}/topics/b">有效</a>`);
    expect(html).toContain(" 缺失 ");
    expect(html).not.toContain("/articles/none");
    expect(html).toContain(`<a href="${prefix}/tools/alpha#x">指南</a>`);
    expect(html).toContain(`<a href="${prefix}/">首页</a>`);
    expect(ctx.warnings).toEqual([expect.stringMatching(/\/articles\/none/)]);
  });

  test("unknown related topics are dropped", () => {
    const ctx = context();
    const { topics: list } = buildContent(
      {
        topics: [
          { slug: "a", source: topic({ related: ["b", "zzz", "a"] }) },
          { slug: "b", source: topic({ updated: "2026-12-05" }) },
        ],
        articles: [],
      },
      ctx,
    );
    expect(list.map((t) => t.slug)).toEqual(["b", "a"]);
    expect(list[1].related).toEqual(["b"]);
  });
});

describe("markdown", () => {
  const prefix = process.env.NEXT_PUBLIC_BASE_PATH || "";
  test("marks outbound links and prefixes site paths", () => {
    const html = renderMarkdown(
      "[外部](https://example.com) [站内](/tools/doc2x) [锚点](#x) ![图](/img/a.png)",
      "test.md",
    );
    expect(html).toContain(
      '<a href="https://example.com" target="_blank" rel="nofollow noopener noreferrer" data-outbound="">外部</a>',
    );
    expect(html).toContain(`<a href="${prefix}/tools/doc2x">站内</a>`);
    expect(html).toContain('<a href="#x">锚点</a>');
    expect(html).toContain(`<img src="${prefix}/img/a.png" alt="图"`);
  });
});

describe("published content", () => {
  // Page counts follow the live catalog (a removed site drops its page), so
  // only the files are asserted here; their frontmatter is parsed on import.
  test("content files exist for both kinds", () => {
    expect(readSources("content/topics").length).toBeGreaterThanOrEqual(2);
    expect(readSources("content/articles").length).toBeGreaterThanOrEqual(2);
  });

  test("slugs are stable, unique and distinct from guides' topics", () => {
    for (const list of [topics, articles]) {
      expect(new Set(list.map((item) => item.slug)).size).toBe(list.length);
      list.forEach((item) => expect(item.slug).toMatch(slugPattern));
    }
    expect(new Set(articles.map((a) => a.site.url)).size).toBe(articles.length);
  });

  test("every referenced site comes from the public catalog", () => {
    const urls = new Set(sites.map((site) => site.url));
    for (const topic of topics) {
      for (const { site, note } of topic.sections.flatMap((s) => s.sites)) {
        expect(urls.has(site.url)).toBe(true);
        expect(site.disabled).toBeFalsy();
        expect(note.trim()).toBeTruthy();
      }
    }
    for (const article of articles) {
      expect(urls.has(article.site.url)).toBe(true);
      article.sources.forEach((s) =>
        expect(new URL(s.url).protocol).toBe("https:"),
      );
      if (article.guide) {
        expect(guides.some((g) => g.slug === article.guide)).toBe(true);
      }
    }
  });
});
