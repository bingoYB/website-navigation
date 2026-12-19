import { notFound } from "next/navigation";
import { Layers, ListChecks } from "lucide-react";
import PageData from "@/components/PageData";
import SiteEntry from "@/components/content/SiteEntry";
import { TopicList } from "@/components/content/lists";
import AdSlot from "@/components/AdSlot";
import { Crumbs, Day, FaqSection, faqPart } from "@/components/content/shared";
import {
  articleLinks,
  findTopic,
  relatedTopics,
  staticParams,
  topicSiteCount,
  topics,
} from "@/data/content";
import { guides } from "@/data/guides";
import { displayName } from "@/utils/display";
import { metadataFor, origin } from "@/utils/seo";

export function generateStaticParams() {
  return staticParams(topics);
}

type Props = { params: Promise<{ slug: string }> };
async function topic({ params }: Props) {
  const { slug } = await params;
  return findTopic(slug) ?? notFound();
}

export async function generateMetadata(props: Props) {
  const { title, description, slug } = await topic(props);
  return metadataFor(title + " · 仙人指路", description, "/topics/" + slug);
}

const guideLinks = Object.fromEntries(guides.map((g) => [g.site.url, g.slug]));

export default async function TopicPage(props: Props) {
  const item = await topic(props);
  const { slug, title, description, sections, updated, faq, html } = item;
  const path = "/topics/" + slug;
  const entries = sections.flatMap((section) => section.sites);
  const parents = [
    { name: "首页", path: "/" },
    { name: "专题", path: "/topics" },
  ];
  const related = relatedTopics(item);
  return (
    <div className="wrap detail content-page">
      <PageData
        path={path}
        name={title}
        description={description}
        parents={parents}
        type="CollectionPage"
        entity={{
          "@type": "ItemList",
          numberOfItems: entries.length,
          itemListElement: entries.map(({ site }, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: displayName(site.name),
            url: site.url,
          })),
        }}
        extra={{ dateModified: updated, hasPart: faqPart(origin + path, faq) }}
      />
      <Crumbs parents={parents} current={title} />
      <article className="content-main">
        <header className="content-hero">
          <p className="content-kicker">
            <Layers size={16} />
            专题 · {topicSiteCount(item)} 个网站
          </p>
          <h1>{title}</h1>
          <p className="content-summary">{description}</p>
          <p className="content-meta">
            仙人指路整理 · 更新于 <Day value={updated} />
          </p>
        </header>
        <section className="content-verdict" aria-labelledby="verdict-heading">
          <h2 id="verdict-heading">
            <ListChecks />
            快速结论
          </h2>
          <ul>
            {entries.map(({ site, note }, index) => (
              <li key={site.url}>
                <a href={"#site-" + (index + 1)}>{displayName(site.name)}</a>：
                {note}
              </li>
            ))}
          </ul>
        </section>
        {sections.map((section, i) => {
          const offset = sections
            .slice(0, i)
            .reduce((sum, s) => sum + s.sites.length, 0);
          return (
            <section
              key={section.heading}
              className="content-section"
              aria-labelledby={"section-" + (i + 1)}
            >
              <h2 id={"section-" + (i + 1)}>{section.heading}</h2>
              {section.intro && (
                <p className="content-intro">{section.intro}</p>
              )}
              <ol className="topic-sites">
                {section.sites.map(({ site, note }, j) => (
                  <SiteEntry
                    key={site.url}
                    id={"site-" + (offset + j + 1)}
                    site={site}
                    note={note}
                    article={articleLinks[site.url]}
                    guide={guideLinks[site.url]}
                  />
                ))}
              </ol>
            </section>
          );
        })}
        {html && (
          <div
            className="content-body"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        )}
        <AdSlot id="topic-end" />
        <FaqSection items={faq} />
      </article>
      {!!related.length && (
        <section className="content-related" aria-labelledby="related-topics">
          <h2 id="related-topics">
            <Layers />
            相关专题
          </h2>
          <TopicList items={related} />
        </section>
      )}
    </div>
  );
}
