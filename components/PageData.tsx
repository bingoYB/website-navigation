import { origin, publisher } from "@/utils/seo";

type Entry = { name: string; path: string };
/** An entry may be a list of outside sites itself: a group of a category. */
type ListEntry = Entry & { sites?: { name: string; url: string }[] };
type Tool = { name: string; url: string; source: string; updated: string };
type NoEntity = { entity?: never; type?: never; extra?: never };
type Props = {
  path: string;
  name: string;
  description: string;
  parents?: Entry[];
} & (
  | ({ entries: ListEntry[]; tool?: never } & NoEntity)
  | ({ tool: Tool; entries?: never } & NoEntity)
  | {
      /** Custom main entity, e.g. an Article or an ItemList of outside sites. */
      entity: Record<string, unknown>;
      type?: "WebPage" | "CollectionPage" | "AboutPage";
      /** Extra page-level properties such as dates or an FAQPage part. */
      extra?: Record<string, unknown>;
      entries?: never;
      tool?: never;
    }
);

// Identities always use the canonical origin, also in preview deployments.
export default function PageData({
  path,
  name,
  description,
  parents = [],
  entries,
  tool,
  entity,
  type,
  extra,
}: Props) {
  const url = origin + path;
  const site = {
    "@type": "WebSite",
    "@id": origin + "/#website",
    name: "仙人指路",
    url: origin + "/",
    inLanguage: "zh-CN",
    publisher,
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
    "@type": type ?? (tool ? "WebPage" : "CollectionPage"),
    "@id": url + "#webpage",
    url,
    name,
    description,
    inLanguage: "zh-CN",
    isPartOf: site,
    breadcrumb,
    citation: tool?.source,
    dateModified: tool?.updated,
    mainEntity: entity
      ? entity
      : tool
        ? {
            "@type": "WebApplication",
            name: tool.name,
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
              item: entry.sites && {
                "@type": "ItemList",
                name: entry.name,
                numberOfItems: entry.sites.length,
                itemListElement: entry.sites.map((site, i) => ({
                  "@type": "ListItem",
                  position: i + 1,
                  name: site.name,
                  url: site.url,
                })),
              },
            })),
          },
    ...extra,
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
