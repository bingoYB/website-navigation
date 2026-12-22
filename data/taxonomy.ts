// Top-level categories of the catalog, and how they line up with the preset
// categories of the HamHome browser extension (bookmark import and sync).
// The seven top-level categories are fixed: none are added, removed or
// renamed, and their ids are public URLs (/nav/<id>) that never change.
// Groups below them grow with the content (see handbook/catalog.md, 两级分类).
// Keep in sync with scripts/taxonomy-v2.json (checked by tests/units/taxonomy.test.ts).

export const topCategories = [
  { id: "tools", title: "工具" },
  { id: "dev", title: "开发" },
  { id: "design", title: "设计" },
  { id: "study", title: "知识" },
  { id: "news", title: "资讯" },
  { id: "life", title: "生活" },
  { id: "films", title: "娱乐" },
] as const;
export type CategoryId = (typeof topCategories)[number]["id"];

/** What a category page is about, in the words people search for: it follows
    the category name in the page title. */
export const categoryKeywords: Record<CategoryId, string> = {
  tools: "AI 助手、文档转换与图片处理",
  dev: "前端、后端、AI 开发与文档教程",
  design: "图标插画、配色与图库素材",
  study: "课程、书籍阅读与语言学习",
  news: "热榜、新闻、科技与财经",
  life: "购物优惠、出行与健康",
  films: "影视、动漫、音乐与游戏",
};

/** HamHome presets: 关键词预设, 「通用」方案, 「专业」方案. */
export type HamhomePreset = "keywords" | "general" | "professional";

// Every preset top-level name -> the closest category here.
export const hamhomeToCategory: Record<
  HamhomePreset,
  Record<string, CategoryId>
> = {
  keywords: {
    技术开发: "dev",
    设计资源: "design",
    工具效率: "tools",
    "AI 人工智能": "tools",
    阅读学习: "study",
    新闻资讯: "news",
    视频影音: "films",
    社交媒体: "news",
    购物消费: "life",
    旅行出行: "life",
    财经金融: "news",
    健康生活: "life",
    娱乐休闲: "films",
    参考资料: "study",
    工作事务: "tools",
  },
  general: {
    学习与知识: "study",
    工作与效率: "tools",
    资讯与阅读: "news",
    技术与开发: "dev",
    生活与兴趣: "life",
  },
  professional: {
    技术: "dev",
    产品与设计: "design",
    内容创作: "design",
    商业与趋势: "news",
    工具与资源: "tools",
  },
};

// Preset sub-categories that belong to another category than their parent.
// Only the 「通用」 preset files design and entertainment under a broader root.
export const hamhomeSubcategories: Partial<
  Record<HamhomePreset, Record<string, Record<string, CategoryId>>>
> = {
  general: {
    工作与效率: { 设计资源: "design" },
    生活与兴趣: { 娱乐: "films" },
  },
};

// Category here -> preset top-level name, for exporting to HamHome.
export const categoryToHamhome: Record<
  CategoryId,
  Record<HamhomePreset, string>
> = {
  tools: { keywords: "工具效率", general: "工作与效率", professional: "工具与资源" },
  dev: { keywords: "技术开发", general: "技术与开发", professional: "技术" },
  design: { keywords: "设计资源", general: "工作与效率", professional: "产品与设计" },
  study: { keywords: "阅读学习", general: "学习与知识", professional: "工具与资源" },
  news: { keywords: "新闻资讯", general: "资讯与阅读", professional: "商业与趋势" },
  life: { keywords: "健康生活", general: "生活与兴趣", professional: "工具与资源" },
  films: { keywords: "视频影音", general: "生活与兴趣", professional: "内容创作" },
};

// The keyword preset is finer than the top level for a few groups.
const groupToKeywords: Record<string, string> = {
  "news/finance": "财经金融",
  "life/shopping": "购物消费",
  "life/travel": "旅行出行",
  "tools/ai": "AI 人工智能",
  "films/fun": "娱乐休闲",
  "films/games": "娱乐休闲",
  "study/knowledge": "参考资料",
  "tools/office": "工作事务",
};

/** Preset name to file a site from this category (and group) under. */
export function hamhomeCategoryFor(
  category: CategoryId,
  preset: HamhomePreset,
  group?: string,
): string {
  return (
    (preset === "keywords" && group
      ? groupToKeywords[category + "/" + group]
      : undefined) ?? categoryToHamhome[category][preset]
  );
}

// Names are compared without spaces, case or full-width differences.
const normalize = (name: string) =>
  name.normalize("NFKC").replace(/\s+/g, "").toLowerCase();
const byName = new Map<string, CategoryId>([
  ...Object.values(hamhomeToCategory).flatMap((names) =>
    Object.entries(names).map(
      ([name, id]) => [normalize(name), id] as [string, CategoryId],
    ),
  ),
  ...topCategories.map(
    ({ id, title }) => [normalize(title), id] as [string, CategoryId],
  ),
]);

const subByName = new Map<string, Map<string, CategoryId>>(
  Object.values(hamhomeSubcategories).flatMap((parents) =>
    Object.entries(parents).map(
      ([parent, children]) =>
        [
          normalize(parent),
          new Map(
            Object.entries(children).map(
              ([name, id]) => [normalize(name), id] as [string, CategoryId],
            ),
          ),
        ] as [string, Map<string, CategoryId>],
    ),
  ),
);

/**
 * Category for a HamHome category path, root first. The first name that
 * matches a preset (or one of our own titles) wins, so user-made sub-categories
 * inherit the mapping of their preset ancestor. A preset sub-category listed in
 * hamhomeSubcategories, directly below that name, overrides it.
 */
export function categoryForHamhome(
  path: string | readonly string[],
): CategoryId | undefined {
  const names = typeof path === "string" ? [path] : path;
  for (const [i, name] of names.entries()) {
    const id = byName.get(normalize(name));
    if (!id) continue;
    const child = names[i + 1];
    return (
      (child === undefined
        ? undefined
        : subByName.get(normalize(name))?.get(normalize(child))) ?? id
    );
  }
  return undefined;
}

/** HamHome stores categories as a flat list linked by parentId. */
export type HamhomeCategory = {
  id: string;
  name: string;
  parentId?: string | null;
};

/** Root-first names of a HamHome category. */
export function hamhomePath(
  categories: readonly HamhomeCategory[],
  id: string,
): string[] {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const path: string[] = [];
  const seen = new Set<string>();
  for (
    let current = byId.get(id);
    current && !seen.has(current.id);
    current = current.parentId ? byId.get(current.parentId) : undefined
  ) {
    seen.add(current.id);
    path.unshift(current.name);
  }
  return path;
}

/**
 * Where the groups behind the old index anchors (/nav/<tab>#<tab>-<n>) live
 * in the new taxonomy. Without an anchor the whole page is the closest match.
 */
export const legacyAnchors: Record<string, { tab: CategoryId; anchor?: string }> = {
  "study-0": { tab: "dev", anchor: "community" },
  "study-1": { tab: "dev", anchor: "frontend" },
  "study-2": { tab: "design" },
  "study-3": { tab: "dev", anchor: "backend" },
  "study-4": { tab: "study", anchor: "books" },
  "life-0": { tab: "news" },
  "life-1": { tab: "news", anchor: "finance" },
  "life-2": { tab: "life", anchor: "shopping" },
  "life-3": { tab: "life", anchor: "services" },
  "life-4": { tab: "films", anchor: "fun" },
  "life-5": { tab: "design", anchor: "assets" },
  "films-0": { tab: "films", anchor: "video" },
  "films-1": { tab: "films", anchor: "anime" },
  "films-2": { tab: "films", anchor: "video" },
  "films-3": { tab: "films", anchor: "video" },
  "films-4": { tab: "films" },
  "tools-0": { tab: "tools", anchor: "software" },
  "tools-1": { tab: "tools", anchor: "directory" },
  "tools-2": { tab: "tools" },
  "tools-3": { tab: "tools", anchor: "files" },
  "tools-4": { tab: "study", anchor: "typing" },
  "tools-5": { tab: "tools", anchor: "network" },
};
