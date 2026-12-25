import type { MetadataRoute } from "next";
import { categories } from "@/data";
import { guides } from "@/data/guides";
import { articles, newest, topics } from "@/data/content";
import { promotion } from "@/data/promotion";
import { origin } from "@/utils/seo";

export const dynamic = "force-static";
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    "/",
    ...categories.map((tab) => "/nav/" + tab.id),
    "/ask",
    "/start",
    "/ai",
    "/about",
    ...(promotion ? ["/promote"] : []),
  ]
    .map((path) => ({ url: origin + path }))
    .concat(
      [
        ...guides.map((g) => ({
          path: "/tools/" + g.slug,
          updated: g.updated as string,
        })),
        { path: "/topics", updated: newest(topics) },
        ...topics.map((t) => ({
          path: "/topics/" + t.slug,
          updated: t.updated,
        })),
        { path: "/articles", updated: newest(articles) },
        ...articles.map((a) => ({
          path: "/articles/" + a.slug,
          updated: a.updated,
        })),
      ].map(({ path, updated }) => ({
        url: origin + path,
        ...(updated && { lastModified: updated }),
      })),
    );
}
