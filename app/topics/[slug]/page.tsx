import { notFound } from "next/navigation";
import { Layers, ListChecks } from "lucide-react";
import PageData from "@/components/PageData";
import { Fan } from "@/components/Emblem";
import SiteIcon from "@/components/SiteIcon";
import Vista from "@/components/Vista";
import SiteEntry from "@/components/content/SiteEntry";
import Toc from "@/components/content/Toc";
import { TopicList } from "@/components/content/lists";
import AdSlot from "@/components/AdSlot";
import AiPick from "@/components/AiPick";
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
import { outline } from "@/utils/outline";
import { metadataFor, origin } from "@/utils/seo";
import { shareImage } from "@/utils/share";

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
  return metadataFor(title + " · 仙人指路", description, "/topics/" + slug, {
    image: shareImage(`topics/${slug}`, title),
  });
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
  const { body, headings } = outline(html);
  const contents = [
    { id: "verdict-heading", text: "快速结论" },
    ...sections.map(({ heading }, i) => ({
      id: "section-" + (i + 1),
      text: heading,
    })),
    ...headings,
    ...(faq.length ? [{ id: "faq-heading", text: "常见问题" }] : []),
  ];
  return (
    <div className="wrap detail content-page" data-cat={item.category}>
      <Vista cat={item.category} />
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
      <article className="leaf">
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
          <Fan sites={entries.map(({ site }) => site)} />
        </header>
        <aside className="leaf-margin">
          <Toc items={contents} />
        </aside>
        <div className="leaf-body">
          <section
            className="content-verdict"
            aria-labelledby="verdict-heading"
          >
            <div className="group-head">
              <h2 id="verdict-heading">
                <ListChecks />
                快速结论
              </h2>
              {/* What follows the first part of the title are details. */}
              <AiPick
                title={title.split(/[：？]/)[0]}
                sites={entries.map(({ site }) => site)}
              />
            </div>
            <ul>
              {entries.map(({ site, note }, index) => (
                <li key={site.url}>
                  <span>
                    <a href={"#site-" + (index + 1)}>
                      {displayName(site.name)}
                    </a>
                    ：{note}
                  </span>
                  <SiteIcon {...site} />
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
              dangerouslySetInnerHTML={{ __html: body }}
            />
          )}
          <AdSlot id="topic-end" />
          <FaqSection items={faq} />
        </div>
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
