import { origin } from "@/utils/seo";

type Entry = { name: string; path: string };
type Props = {
  path: string;
  name: string;
  description: string;
  parents?: Entry[];
} & (
  | { entries: Entry[]; tool?: never }
  | { tool: { url: string; source: string }; entries?: never }
);

// Use the same canonical identities on the main site and the Pages mirror.
export default function PageData({
  path,
  name,
  description,
  parents = [],
  entries,
  tool,
}: Props) {
  const url = origin + path;
  const site = {
    "@type": "WebSite",
    "@id": origin + "/#website",
    name: "仙人指路",
    url: origin + "/",
    inLanguage: "zh-CN",
  };
  const breadcrumb = parents.length
    ? {
        "@type": "BreadcrumbList",
        itemListElement: [...parents, { name, path }].map((entry, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: entry.name,
          item: origin + entry.path,
        })),
      }
    : undefined;
  const page = {
    "@type": tool ? "WebPage" : "CollectionPage",
    "@id": url + "#webpage",
    url,
    name,
    description,
    inLanguage: "zh-CN",
    isPartOf: site,
    breadcrumb,
    citation: tool?.source,
    mainEntity: tool
      ? {
          "@type": "WebApplication",
          name,
          description,
          url: tool.url,
        }
      : {
          "@type": "ItemList",
          itemListElement: entries.map((entry, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: entry.name,
            url: origin + entry.path,
          })),
        },
  };
  const json = JSON.stringify({
    "@context": "https://schema.org",
    ...page,
  }).replace(/</g, "\\u003c");
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}
