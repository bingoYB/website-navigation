import type { MetadataRoute } from "next";
import { categories } from "@/data";
import { guides } from "@/data/guides";
import { origin } from "@/utils/seo";

export const dynamic = "force-static";
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    "/",
    ...categories.map((tab) => "/nav/" + tab.id),
    ...guides.map((item) => "/tools/" + item.slug),
  ].map((path) => ({ url: origin + path }));
}
