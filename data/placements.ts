// Ad placement registry. Each placement is a fixed spot reserved for ads or
// paid promotion; creatives for it live in data/ads.json. A placement renders
// nothing until it has a valid, currently active creative.

export const placementIds = [
  "home-hero",
  "home-mid",
  "category-top",
  "category-inline",
  "guide-end",
  "sidebar-foot",
  "footer-text",
  "topic-inline",
  "topic-end",
  "article-inline",
  "article-end",
] as const;
export type PlacementId = (typeof placementIds)[number];

export const adKinds = ["card", "banner", "tile", "text", "network"] as const;
export type AdKind = (typeof adKinds)[number];

export type Placement = {
  /** Route the placement belongs to. */
  page: string;
  /** Where on the page it sits, in page-reading order. */
  position: string;
  /**
   * Visual form. "cards" is a native promoted-card row, "tile" a picture in a
   * glass frame of the home stage (.hero-tile in styles/scene.css).
   */
  format: "banner" | "cards" | "tile" | "text";
  /** Creative kinds this placement accepts. */
  kinds: readonly AdKind[];
  /** Maximum creatives shown at once. */
  max: number;
  /** Reserved box and artwork guidance, enforced by components/ads.css. */
  size: string;
  /** Maximum characters for title and description. */
  limits: { title: number; desc: number };
  /** Full-width page area: the slot adds the page gutter itself (.wrap). */
  wrap?: boolean;
  /** Rendered in pages today. Reserved placements wait for their pages. */
  live: boolean;
};

const banner = {
  format: "banner",
  kinds: ["banner", "network"],
  max: 1,
  size: "横幅：高 88px（≤560px 宽度时 76px），宽度占满内容区；image 为 1:1 标志图，建议 128×128",
  limits: { title: 24, desc: 48 },
} as const;
const cards = {
  format: "cards",
  kinds: ["card"],
  max: 4,
  size: "推广卡片：与网站卡片同尺寸（最小高 94/85/76px，随断点变化），最多 4 张；image 为 1:1 图标，建议 96×96",
  limits: { title: 16, desc: 30 },
} as const;
const tile = {
  format: "tile",
  kinds: ["tile"],
  max: 1,
  size: "画框：宽 256px，高 163px，常用网站排成两行时约 263px；窄屏为高 68px 的横条，左侧 86×48 缩略图。image 必填，建议 1024×1024，主体放在中间",
  limits: { title: 13, desc: 16 },
} as const;
const text = {
  format: "text",
  kinds: ["text"],
  max: 1,
  size: "单行文字：高 34px，超出省略",
  limits: { title: 14, desc: 0 },
} as const;

export const placements: Record<PlacementId, Placement> = {
  "home-hero": {
    ...tile,
    page: "/",
    position: "首页第一屏，常用网站（Dashboard）右侧；窄屏在其下方。没有广告时显示“今日指路”（DailySite）",
    live: true,
  },
  "home-mid": {
    ...banner,
    page: "/",
    position: "首页，全站目录（Directory）之后、“按任务找工具”之前",
    wrap: true,
    live: true,
  },
  "category-top": {
    ...cards,
    page: "/nav/[tab]",
    position: "分类页，细分导航（.subnav）之后",
    live: true,
  },
  "category-inline": {
    ...banner,
    page: "/nav/[tab]",
    position: "分类页，第 2 个分组之后",
    live: true,
  },
  "guide-end": {
    ...banner,
    page: "/tools/[slug]",
    position: "工具指南页，“相关工具”之前",
    live: true,
  },
  "sidebar-foot": {
    ...text,
    page: "全站",
    position: "侧栏底部操作区之前；侧栏收起时隐藏",
    limits: { title: 12, desc: 0 },
    live: true,
  },
  "footer-text": {
    ...text,
    page: "全站",
    position: "页脚文字链接",
    live: true,
  },
  "topic-inline": {
    ...banner,
    page: "专题页",
    position: "专题正文中部",
    live: false,
  },
  "topic-end": {
    ...cards,
    page: "/topics/[slug]",
    position: "专题页，网站列表和正文之后、常见问题之前",
    live: true,
  },
  "article-inline": {
    ...banner,
    page: "文章页",
    position: "文章正文中部",
    live: false,
  },
  "article-end": {
    ...banner,
    page: "/articles/[slug]",
    position: "文章页，正文之后、常见问题之前",
    live: true,
  },
};

/** Routes that never show ads, including site-wide placements. */
export const adFreeRoutes = ["/admin", "/me"];

export function adFree(pathname: string | null) {
  return adFreeRoutes.some(
    (route) => pathname === route || !!pathname?.startsWith(route + "/"),
  );
}
