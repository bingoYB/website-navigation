import {
  categoryForHamhome,
  categoryToHamhome,
  hamhomeCategoryFor,
  hamhomePath,
  hamhomeToCategory,
  legacyAnchors,
  topCategories,
  type HamhomePreset,
} from "../../data/taxonomy";
import { groupAnchor, resolveLegacyAnchor } from "../../utils/groupAnchor";
import taxonomy from "../../scripts/taxonomy-v2.json";

const ids = topCategories.map((c) => c.id) as string[];
const presets = Object.keys(hamhomeToCategory) as HamhomePreset[];

test("top-level categories match the migration source", () => {
  expect(topCategories.map(({ id, title }) => ({ id, title }))).toEqual(
    taxonomy.categories.map(({ id, title }) => ({ id, title })),
  );
  // Published category URLs must survive the taxonomy.
  expect(ids).toEqual(expect.arrayContaining(["study", "life", "films", "tools"]));
});

test("group vocabulary has unique slugs and descriptions", () => {
  for (const category of taxonomy.categories) {
    expect(category.description.trim()).toBeTruthy();
    const slugs = category.groups.map((g) => g.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const group of category.groups) {
      expect(group.slug).toMatch(/^[a-z][a-z0-9-]*$/);
      expect(group.description.trim()).toBeTruthy();
    }
  }
  const urls = taxonomy.categories.flatMap((c) => c.groups.flatMap((g) => g.sites));
  expect(new Set(urls).size).toBe(urls.length);
});

test("every HamHome preset name maps to a category", () => {
  expect(Object.keys(hamhomeToCategory.keywords)).toEqual([
    "技术开发", "设计资源", "工具效率", "AI 人工智能", "阅读学习", "新闻资讯", "视频影音",
    "社交媒体", "购物消费", "旅行出行", "财经金融", "健康生活", "娱乐休闲", "参考资料", "工作事务",
  ]);
  expect(Object.keys(hamhomeToCategory.general)).toEqual([
    "学习与知识", "工作与效率", "资讯与阅读", "技术与开发", "生活与兴趣",
  ]);
  expect(Object.keys(hamhomeToCategory.professional)).toEqual([
    "技术", "产品与设计", "内容创作", "商业与趋势", "工具与资源",
  ]);
  for (const preset of presets)
    for (const id of Object.values(hamhomeToCategory[preset])) expect(ids).toContain(id);
});

test("every category exports to an existing preset name", () => {
  expect(Object.keys(categoryToHamhome).sort()).toEqual([...ids].sort());
  for (const id of topCategories.map((c) => c.id))
    for (const preset of presets)
      expect(hamhomeToCategory[preset]).toHaveProperty([categoryToHamhome[id][preset]]);
  expect(hamhomeCategoryFor("news", "keywords", "finance")).toBe("财经金融");
  expect(hamhomeCategoryFor("news", "general", "finance")).toBe("资讯与阅读");
  expect(hamhomeCategoryFor("life", "keywords", "shopping")).toBe("购物消费");
  expect(hamhomeCategoryFor("life", "keywords")).toBe("健康生活");
});

test("HamHome paths resolve by name from the root", () => {
  expect(categoryForHamhome("技术开发")).toBe("dev");
  expect(categoryForHamhome(["AI人工智能"])).toBe("ai");
  expect(categoryForHamhome(["ＡＩ 人工智能", "绘图"])).toBe("ai");
  expect(categoryForHamhome(["产品与设计", "前端"])).toBe("design");
  // A custom root falls through to the preset below it.
  expect(categoryForHamhome(["我的书签", "财经金融"])).toBe("news");
  // Our own titles are understood too.
  expect(categoryForHamhome("影音娱乐")).toBe("films");
  expect(categoryForHamhome(["随便看看"])).toBeUndefined();

  const tree = [
    { id: "1", name: "技术与开发", parentId: null },
    { id: "2", name: "前端框架", parentId: "1" },
    { id: "3", name: "React", parentId: "2" },
    { id: "a", name: "循环", parentId: "b" },
    { id: "b", name: "引用", parentId: "a" },
  ];
  expect(hamhomePath(tree, "3")).toEqual(["技术与开发", "前端框架", "React"]);
  expect(categoryForHamhome(hamhomePath(tree, "3"))).toBe("dev");
  expect(hamhomePath(tree, "a")).toEqual(["引用", "循环"]);
  expect(hamhomePath(tree, "missing")).toEqual([]);
});

test("old index anchors point at groups that exist in the new catalog", () => {
  const legacy = { study: 5, life: 6, films: 5, tools: 6 };
  const keys = Object.entries(legacy).flatMap(([tab, count]) =>
    Array.from({ length: count }, (_, i) => tab + "-" + i),
  );
  expect(Object.keys(legacyAnchors).sort()).toEqual(keys.sort());
  for (const { tab, anchor } of Object.values(legacyAnchors)) {
    const category = taxonomy.categories.find((c) => c.id === tab);
    expect(category).toBeDefined();
    if (anchor)
      expect(category.groups.find((g) => g.slug === anchor)?.sites.length).toBeGreaterThan(0);
  }
});

test("group anchors use slugs and fall back to list positions", () => {
  expect(groupAnchor("tools", { slug: "convert" }, 0)).toBe("convert");
  expect(groupAnchor("tools", {}, 2)).toBe("tools-2");
});

test("old anchors resolve against old and new catalogs", () => {
  const legacyGroups = [{}, {}, {}];
  expect(resolveLegacyAnchor("tools", "tools-2", legacyGroups)).toEqual({ anchor: "tools-2" });
  expect(resolveLegacyAnchor("tools", "tools-7", legacyGroups)).toBeNull();

  const tools = [{ slug: "convert" }, { slug: "software" }, { slug: "files" }];
  expect(resolveLegacyAnchor("tools", "tools-3", tools)).toEqual({ anchor: "files" });
  // Moved to another category.
  expect(resolveLegacyAnchor("tools", "tools-4", tools)).toEqual({ tab: "study", anchor: "typing" });
  expect(resolveLegacyAnchor("study", "study-2", [{ slug: "courses" }])).toEqual({ tab: "design" });
  // Moved to a category page this build does not have yet: stay here.
  expect(resolveLegacyAnchor("tools", "tools-4", tools, ["tools", "life"])).toEqual({});
  expect(resolveLegacyAnchor("tools", "tools-4", tools, ["tools", "study"])).toEqual({
    tab: "study",
    anchor: "typing",
  });
  // Split up: the page itself is the closest match.
  expect(resolveLegacyAnchor("tools", "tools-2", tools)).toEqual({});
  // Mapped group not created yet: page top.
  expect(resolveLegacyAnchor("tools", "tools-5", tools)).toEqual({});
  // Unknown index on a slugged page uses the position.
  expect(resolveLegacyAnchor("dev", "dev-1", [{ slug: "community" }, { slug: "frontend" }])).toEqual({
    anchor: "frontend",
  });
  // Not an old anchor.
  expect(resolveLegacyAnchor("tools", "convert", tools)).toBeNull();
  expect(resolveLegacyAnchor("design", "design-tools", [{ slug: "design-tools" }])).toBeNull();
  expect(resolveLegacyAnchor("tools", "study-1", tools)).toBeNull();
});
