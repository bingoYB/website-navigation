import type { Metadata } from "next";

export const origin = new URL(
  process.env.SITE_URL || "https://nav.imbingo.top",
).origin;

export function metadataFor(
  title: string,
  description: string,
  path: string,
): Metadata {
  const url = origin + path;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      images: [
        {
          url: origin + "/brand/share.png",
          width: 1200,
          height: 630,
          alt: "仙人指路",
        },
      ],
      locale: "zh_CN",
    },
  };
}
