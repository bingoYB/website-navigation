import type { MetadataRoute } from "next";
import { assetPath } from "@/utils/assetPath";

export const dynamic = "force-static";

const icon = (file: string, size: number, purpose: "any" | "maskable") => ({
  src: assetPath("/brand/" + file),
  sizes: size + "x" + size,
  type: "image/png",
  purpose,
});

/** Lets Chrome and Edge install the site as an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: assetPath("/"),
    name: "仙人指路",
    short_name: "仙人指路",
    description: "山水之间的网址导航：时间、搜索和你的常用网站。",
    lang: "zh-CN",
    start_url: assetPath("/"),
    scope: assetPath("/"),
    // Keeps the back and reload buttons. iOS before 26 reads it as a bookmark
    // that opens in Safari, where the visitor's favorites are stored.
    display: "minimal-ui",
    background_color: "#edf2f6",
    icons: [
      icon("icon-192.png", 192, "any"),
      icon("icon-512.png", 512, "any"),
      icon("icon-maskable-512.png", 512, "maskable"),
    ],
  };
}
