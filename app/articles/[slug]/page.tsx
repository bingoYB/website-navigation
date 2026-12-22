import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, BookOpen, FileText } from "lucide-react";
import PageData from "@/components/PageData";
import { Emblem } from "@/components/Emblem";
import Pin from "@/components/Pin";
import SiteIcon from "@/components/SiteIcon";
import Vista from "@/components/Vista";
import Toc from "@/components/content/Toc";
import { Card } from "@/components/navItem";
import AdSlot from "@/components/AdSlot";
import { Crumbs, Day, FaqSection, faqPart } from "@/components/content/shared";
import {
  articleLinks,
  articles,
  findArticle,
  staticParams,
} from "@/data/content";
import { guides } from "@/data/guides";
import { displayName, summary } from "@/utils/display";
import { outline } from "@/utils/outline";
import { brandImage, metadataFor, origin, publisher } from "@/utils/seo";
import { shareImage } from "@/utils/share";

export function generateStaticParams() {
  return staticParams(articles);
}

type Props = { params: Promise<{ slug: string }> };
async function article({ params }: Props) {
  const { slug } = await params;
  return findArticle(slug) ?? notFound();
}

export async function generateMetadata(props: Props) {
  const { title, description, slug, published, updated } = await article(props);
  return metadataFor(title + " · 仙人指路", description, "/articles/" + slug, {
    image: shareImage(`articles/${slug}`, title),
    published,
    updated,
  });
}

const guideLinks = Object.fromEntries(guides.map((g) => [g.site.url, g.slug]));

export default async function ArticlePage(props: Props) {
  const {
    slug,
    title,
    description,
    site,
    available,
    tags,
    published,
    updated,
    sources,
    faq,
    alternatives,
    guide,
    html,
    category,
  } = await article(props);
  const path = "/articles/" + slug;
  const url = origin + path;
  const name = displayName(site.name);
  const parents = [
    { name: "首页", path: "/" },
    { name: "文章", path: "/articles" },
  ];
  const { body, headings } = outline(html);
  const contents = [
    ...headings,
    ...(faq.length ? [{ id: "faq-heading", text: "常见问题" }] : []),
    { id: "sources-heading", text: "官方资料" },
  ];
  return (
    <div className="wrap detail content-page" data-cat={category}>
      <Vista cat={category} />
      <PageData
        path={path}
        name={title}
        description={description}
        parents={parents}
        type="WebPage"
        entity={{
          "@type": "Article",
          "@id": url + "#article",
          headline: title,
          image: origin + (shareImage(`articles/${slug}`, title) ?? brandImage),
          description,
          inLanguage: "zh-CN",
          datePublished: published,
          dateModified: updated,
          author: publisher,
          publisher,
          keywords: tags,
          about: {
            "@type": "WebSite",
            name,
            url: available ? site.url : undefined,
          },
          citation: sources.map((source) => ({
            "@type": "CreativeWork",
            name: source.title,
            url: source.url,
          })),
          mainEntityOfPage: { "@id": url + "#webpage" },
        }}
        extra={{
          datePublished: published,
          dateModified: updated,
          hasPart: faqPart(url, faq),
        }}
      />
      <Crumbs parents={parents} current={title} />
      <article className="leaf">
        <header className="content-hero">
          <p className="content-kicker">
            <FileText size={16} />
            网站介绍
          </p>
          <h1>{title}</h1>
          <p className="content-summary">{description}</p>
          <p className="content-meta">
            仙人指路整理 · 发布于 <Day value={published} /> · 更新于{" "}
            <Day value={updated} />
          </p>
          {!!tags.length && (
            <ul className="article-tags" aria-label="标签">
              {tags.map((tag) => (
                <li key={tag}>{tag}</li>
              ))}
            </ul>
          )}
          <Emblem site={site} />
        </header>
        <aside className="leaf-margin">
          <section className="article-site" aria-label={name + " 网站信息"}>
            <SiteIcon {...site} />
            <div className="article-site-body">
              <strong>{name}</strong>
              <span>
                {available ? summary(site.name, site.desc) : "暂时失效"}
              </span>
              {available && <span>{new URL(site.url).hostname}</span>}
            </div>
            <div className="article-site-actions">
              {available ? (
                <a
                  className="article-visit"
                  href={site.url}
                  data-outbound={name}
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                >
                  访问网站
                  <ArrowUpRight size={17} />
                </a>
              ) : (
                <span className="article-off">网站暂时无法访问</span>
              )}
              {guide && (
                <Link
                  className="article-guide"
                  href={"/tools/" + guide}
                  prefetch={false}
                >
                  <BookOpen size={15} />
                  使用指南
                </Link>
              )}
              {available && <Pin site={site} labelled />}
            </div>
          </section>
          <Toc items={contents} />
        </aside>
        <div className="leaf-body">
          <div
            className="content-body"
            dangerouslySetInnerHTML={{ __html: body }}
          />
          <AdSlot id="article-end" />
          <FaqSection items={faq} />
          <section
            className="content-sources"
            aria-labelledby="sources-heading"
          >
            <h2 id="sources-heading">官方资料</h2>
            <ul>
              {sources.map((source) => (
                <li key={source.url}>
                  <a
                    href={source.url}
                    data-outbound=""
                    target="_blank"
                    rel="nofollow noopener noreferrer"
                  >
                    {source.title}
                    <ArrowUpRight size={14} />
                  </a>
                  <small>{new URL(source.url).hostname}</small>
                </li>
              ))}
            </ul>
            <p>
              文中的功能、额度和限制以上述官方页面为准，网站更新后可能变化。
            </p>
          </section>
        </div>
      </article>
      {!!alternatives.length && (
        <section className="content-related" aria-labelledby="alternatives">
          <h2 id="alternatives">同类网站</h2>
          <div className="grid">
            {alternatives.map((item) => (
              <Card
                key={item.url}
                site={item}
                slug={guideLinks[item.url]}
                article={articleLinks[item.url]}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
