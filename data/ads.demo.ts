import type { CreativeInput } from "../utils/ads";

// Placeholder creatives for local previews (NEXT_PUBLIC_ADS_DEMO=1). They fill
// every live placement so each slot can be checked in both themes and on
// mobile. Never shipped: verify-export fails if they reach a normal build.
const demo = (slot: string) => "https://example.com/?ads-demo=" + slot;

export const demoAds: CreativeInput[] = [
  {
    id: "demo-home-hero",
    slot: "home-hero",
    kind: "tile",
    label: "广告",
    title: "示例画框：品牌或活动",
    desc: "图片铺满，文字在下方",
    url: demo("home-hero"),
    image: "/brand/share.png",
  },
  {
    id: "demo-home-mid",
    slot: "home-mid",
    kind: "banner",
    label: "广告",
    title: "示例横幅：这里可以展示品牌或活动",
    desc: "横幅高 88px，宽度占满内容区，左侧为 1:1 标志图",
    url: demo("home-mid"),
    image: "/brand/mountain.svg",
  },
  ...["设计素材库", "在线文档协作", "云端笔记", "AI 写作助手"].map(
    (title, i) => ({
      id: "demo-category-top-" + (i + 1),
      slot: "category-top" as const,
      kind: "card" as const,
      label: "推广" as const,
      title,
      desc: "示例推广卡片，外观与网站卡片一致",
      url: demo("category-top-" + (i + 1)),
    }),
  ),
  {
    id: "demo-category-inline",
    slot: "category-inline",
    kind: "banner",
    label: "推广",
    title: "示例推广：付费收录的网站可以出现在这里",
    desc: "位于分类页第 2 个分组之后",
    url: demo("category-inline"),
  },
  {
    id: "demo-guide-end",
    slot: "guide-end",
    kind: "banner",
    label: "赞助",
    title: "示例赞助：与本工具相关的服务",
    desc: "位于工具指南页“相关工具”之前",
    url: demo("guide-end"),
  },
  ...["PDF 编辑器", "在线白板", "效率插件", "图床服务"].map((title, i) => ({
    id: "demo-topic-end-" + (i + 1),
    slot: "topic-end" as const,
    kind: "card" as const,
    label: "推广" as const,
    title,
    desc: "示例推广卡片，位于专题网站列表之后",
    url: demo("topic-end-" + (i + 1)),
  })),
  {
    id: "demo-article-end",
    slot: "article-end",
    kind: "banner",
    label: "赞助",
    title: "示例赞助：与本文网站相关的服务",
    desc: "位于文章正文之后、常见问题之前",
    url: demo("article-end"),
  },
  {
    id: "demo-sidebar-foot",
    slot: "sidebar-foot",
    kind: "text",
    label: "赞助",
    title: "示例侧栏赞助商",
    url: demo("sidebar-foot"),
  },
  {
    id: "demo-footer-text",
    slot: "footer-text",
    kind: "text",
    label: "赞助",
    title: "示例页脚赞助链接",
    url: demo("footer-text"),
  },
];
