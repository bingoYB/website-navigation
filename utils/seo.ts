import type { Metadata } from "next";
import { repoUrl } from "./config";

export const origin = new URL(process.env.SITE_URL || "https://nav.imbingo.top")
  .origin;

export const brandImage = "/brand/share.png";

/** Who runs the site; the pages name it as author and publisher. */
export const publisher = {
  "@type": "Organization",
  "@id": origin + "/#organization",
  name: "仙人指路",
  url: origin + "/",
  logo: {
    "@type": "ImageObject",
    url: origin + "/brand/apple-touch-icon.png",
    width: 180,
    height: 180,
  },
  sameAs: [repoUrl],
};

type Options = {
  /** Root-relative 1200×630 picture; the brand's when the page has none. */
  image?: string;
  /** Dates of an article; other pages are plain website pages. */
  published?: string;
  updated?: string;
};

export function metadataFor(
  title: string,
  description: string,
  path: string,
  { image = brandImage, published, updated }: Options = {},
): Metadata {
  const url = origin + path;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      ...(published
        ? { type: "article", publishedTime: published, modifiedTime: updated }
        : { type: "website" }),
      siteName: "仙人指路",
      title,
      description,
      url,
      images: [
        {
          url: origin + image,
          width: 1200,
          height: 630,
          alt: image === brandImage ? "仙人指路" : title,
        },
      ],
      locale: "zh_CN",
    },
  };
}
