import Link from "next/link";
import { ArrowRight, Layers, Newspaper } from "lucide-react";
import { iconStyle } from "@/components/Emblem";
import SiteIcon from "@/components/SiteIcon";
import { Painting } from "@/components/Vista";
import { categories } from "@/data";
import {
  articles,
  topics,
  topicSiteCount,
  topicsFor,
  type Article,
  type Topic,
} from "@/data/content";
import { Day } from "./shared";
import "@/styles/content.css";

const categoryTitles = Object.fromEntries(
  categories.map(({ id, title }) => [id, title]),
);

export function TopicList({ items }: { items: Topic[] }) {
  return (
    <ul className="content-list">
      {items.map((topic) => (
        <li key={topic.slug}>
          <Link
            className="content-card topic-card"
            href={"/topics/" + topic.slug}
            data-cat={topic.category}
            prefetch={false}
          >
            <Painting />
            <span className="slip" aria-hidden="true">
              {categoryTitles[topic.category ?? ""] ?? "专题"}
            </span>
            <span className="content-card-body">
              <strong>{topic.title}</strong>
              <span className="content-card-desc">{topic.description}</span>
              <span className="icon-row" aria-hidden="true">
                {topic.sections
                  .flatMap((section) => section.sites)
                  .slice(0, 6)
                  .map(({ site }) => (
                    <SiteIcon key={site.url} {...site} />
                  ))}
              </span>
              <small>
                {topicSiteCount(topic)} 个网站 · 更新于{" "}
                <Day value={topic.updated} />
              </small>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function ArticleList({ items }: { items: Article[] }) {
  return (
    <ul className="content-list">
      {items.map((article) => (
        <li key={article.slug}>
          <Link
            className="content-card article-card"
            href={"/articles/" + article.slug}
            prefetch={false}
          >
            <span className="cover" style={iconStyle(article.site.url)}>
              <SiteIcon {...article.site} />
            </span>
            <span className="content-card-body">
              <strong>{article.title}</strong>
              <span className="content-card-desc">{article.description}</span>
              <small>
                {article.tags.slice(0, 3).join(" · ")}
                {!!article.tags.length && " · "}
                <Day value={article.updated} />
              </small>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Home page block: a few topics and the latest articles, as static links. */
export function HomeContent() {
  if (!topics.length && !articles.length) return null;
  return (
    <section className="wrap content-home" aria-labelledby="content-heading">
      <div className="section-head">
        <h2 id="content-heading">
          <Layers />
          专题与文章
        </h2>
        <Link className="more" href="/topics" prefetch={false}>
          全部专题
          <ArrowRight size={15} />
        </Link>
      </div>
      <TopicList items={topics.slice(0, 4)} />
      {!!articles.length && (
        <div className="content-latest">
          <h3>
            <Newspaper size={17} />
            最新文章
          </h3>
          {articles.slice(0, 5).map((article) => (
            <Link
              key={article.slug}
              href={"/articles/" + article.slug}
              prefetch={false}
            >
              <SiteIcon {...article.site} />
              <span>{article.title}</span>
              <Day value={article.updated} />
            </Link>
          ))}
          <Link className="more" href="/articles" prefetch={false}>
            全部文章
            <ArrowRight size={15} />
          </Link>
        </div>
      )}
    </section>
  );
}

/** Category page block: its newest topics, rendered only when it has any. */
export function RelatedTopics({ category }: { category: string }) {
  const items = topicsFor(category);
  if (!items.length) return null;
  return (
    <section className="wrap content-related" aria-labelledby="related-topics">
      <h2 id="related-topics">
        <Layers />
        相关专题
      </h2>
      <TopicList items={items.slice(0, 4)} />
      {items.length > 4 && (
        <Link className="more" href="/topics" prefetch={false}>
          全部专题
          <ArrowRight size={15} />
        </Link>
      )}
    </section>
  );
}
